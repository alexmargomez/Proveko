package commands

import (
	"fmt"
	"go/parser"
	"go/token"
	"io/fs"
	"os"
	"path/filepath"
	"strings"

	"proveko-cli/internal/workspace"
)

const (
	maxGoLines    = 450
	maxSdkTsLines = 250
	maxMfeTsLines = 300
)

var canonicalMfeFiles = []string{
	"index.tsx",
	"domain/models.ts",
	"domain/rules.ts",
	"domain/ports.ts",
	"application/actions.ts",
	"infrastructure/mappers.ts",
	"infrastructure/httpRepository.ts",
}

func RunAudit(root string, args []string) error {
	var serviceFilter string
	strictFrontends := false
	for i := 0; i < len(args); i++ {
		switch args[i] {
		case "--service":
			if i+1 < len(args) {
				i++
				serviceFilter = strings.TrimSpace(args[i])
			}
		case "--strict-frontends":
			strictFrontends = true
		}
	}

	var issues []string
	var queued []string

	// 1. Audit Go files across core, services, tools
	goRoots := []string{
		filepath.Join(root, "core"),
		filepath.Join(root, "services"),
		filepath.Join(root, "tools"),
	}
	if serviceFilter != "" {
		goRoots = []string{filepath.Join(root, "services", serviceFilter)}
	}
	for _, dir := range goRoots {
		auditGoTree(root, dir, &issues)
	}

	// 2. Audit core/frontend-shell hexagonal architecture (always enforced)
	if serviceFilter == "" {
		auditCoreShellFrontend(root, &issues)
	}

	// 3. Audit service directory anatomy & go.mod Share-Nothing
	services, err := workspace.ListServices(root)
	if err != nil {
		return err
	}
	for _, svc := range services {
		if serviceFilter != "" && svc.ServiceKey != serviceFilter {
			continue
		}
		auditServiceAnatomy(root, svc, strictFrontends, &issues, &queued)
	}

	if len(queued) > 0 {
		fmt.Printf("[info] %d frontend files queued for Phases 3-8 (enforce with --strict-frontends)\n", len(queued))
	}
	if len(issues) > 0 {
		for _, msg := range issues {
			fmt.Fprintf(os.Stderr, "  [FAIL] %s\n", msg)
		}
		return fmt.Errorf("architecture audit failed with %d violation(s)", len(issues))
	}
	fmt.Println("[ok] architecture audit passed with 0 violations")
	return nil
}

func auditGoTree(root, dir string, issues *[]string) {
	fset := token.NewFileSet()
	_ = filepath.WalkDir(dir, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() {
			if d.Name() == "node_modules" || d.Name() == ".git" || d.Name() == "public" {
				return filepath.SkipDir
			}
			return nil
		}
		if !strings.HasSuffix(d.Name(), ".go") || strings.HasSuffix(d.Name(), "_test.go") {
			return nil
		}
		raw, rErr := os.ReadFile(path)
		if rErr != nil {
			return nil
		}
		rel, _ := filepath.Rel(root, path)
		content := string(raw)
		lines := strings.Count(content, "\n") + 1
		if lines > maxGoLines {
			*issues = append(*issues, fmt.Sprintf("%s: %d lines exceeds %d", rel, lines, maxGoLines))
		}
		checkForbiddenGoDirectives(rel, content, issues)

		astFile, pErr := parser.ParseFile(fset, path, raw, parser.ImportsOnly)
		if pErr != nil {
			*issues = append(*issues, fmt.Sprintf("%s: parse error: %v", rel, pErr))
			return nil
		}
		isPureLayer := strings.Contains(rel, "/internal/domain/") || strings.Contains(rel, "/internal/application/")
		isCore := strings.HasPrefix(rel, "core/")
		for _, imp := range astFile.Imports {
			impPath := strings.Trim(imp.Path.Value, `"`)
			if impPath == "html/template" || impPath == "text/template" {
				*issues = append(*issues, fmt.Sprintf("%s: forbidden template import %q", rel, impPath))
			}
			if isPureLayer {
				checkPureLayerImport(rel, impPath, isCore, issues)
			}
		}
		if isPureLayer && !isCore && strings.Contains(content, "DBName") {
			*issues = append(*issues, fmt.Sprintf("%s: physical DBName referenced inside pure domain/application layer", rel))
		}
		return nil
	})
}

func checkForbiddenGoDirectives(rel, content string, issues *[]string) {
	for _, line := range strings.Split(content, "\n") {
		trim := strings.TrimSpace(line)
		if !strings.HasPrefix(trim, "//go:embed ") {
			continue
		}
		target := strings.TrimSpace(strings.TrimPrefix(trim, "//go:embed "))
		for _, suffix := range []string{".js", ".css", ".html", ".d.ts"} {
			if strings.HasSuffix(target, suffix) {
				*issues = append(*issues, fmt.Sprintf("%s: forbidden UI embed directive %q", rel, trim))
			}
		}
		for _, dirTok := range []string{"ui_dist", "embed_dist", "assets/"} {
			if strings.Contains(target, dirTok) {
				*issues = append(*issues, fmt.Sprintf("%s: forbidden UI embed directive %q", rel, trim))
			}
		}
	}
}

func checkPureLayerImport(rel, impPath string, isCore bool, issues *[]string) {
	forbidden := []string{
		"github.com/jackc/pgx",
		"database/sql",
		"github.com/go-chi/chi",
		"net/http",
		"encoding/csv",
		"golang.org/x/crypto/argon2",
		"/internal/infrastructure/",
		"/internal/platform/dbpool",
		"/internal/platform/httpx",
		"/internal/platform/gateway",
	}
	if !isCore {
		forbidden = append(forbidden, "/internal/platform/authguard", "/internal/platform/licensegate")
	}
	for _, bad := range forbidden {
		if impPath == bad || strings.Contains(impPath, bad) {
			*issues = append(*issues, fmt.Sprintf("%s: pure layer imports forbidden package %q", rel, impPath))
		}
	}
}

func auditServiceAnatomy(root string, svc workspace.ServiceInfo, strictFE bool, issues, queued *[]string) {
	for _, req := range []string{"manifest.json", "Dockerfile", ".env.example", "backend/go.mod", "backend/cmd/main.go"} {
		if _, err := os.Stat(filepath.Join(svc.Dir, req)); err != nil {
			*issues = append(*issues, fmt.Sprintf("[%s] missing required file %s", svc.ServiceKey, req))
		}
	}
	if raw, err := os.ReadFile(filepath.Join(svc.BackendDir, "go.mod")); err == nil {
		txt := string(raw)
		if strings.Contains(txt, "replace ") || strings.Contains(txt, "../") {
			*issues = append(*issues, fmt.Sprintf("[%s] Share-Nothing violation in backend/go.mod", svc.ServiceKey))
		}
		for _, line := range strings.Split(txt, "\n") {
			if strings.Contains(line, "golang.org/x/crypto") && !strings.Contains(line, "// indirect") {
				*issues = append(*issues, fmt.Sprintf("[%s] direct crypto/argon2 dependency in backend/go.mod", svc.ServiceKey))
			}
		}
	}

	if svc.HasFrontend {
		limit := maxMfeTsLines
		enforce := true
		_ = strictFE
		if svc.ServiceKey == "ms-platform" {
			limit = maxSdkTsLines
		}
		if enforce && svc.ServiceKey != "ms-platform" {
			for _, reqFile := range canonicalMfeFiles {
				if _, err := os.Stat(filepath.Join(svc.FrontendDir, reqFile)); err != nil {
					*issues = append(*issues, fmt.Sprintf("[%s] missing required canonical frontend file %s", svc.ServiceKey, reqFile))
				}
			}
		}
		ownPrefix := "/api/v1/" + strings.TrimPrefix(svc.ServiceKey, "ms-")
		_ = filepath.WalkDir(svc.FrontendDir, func(path string, d fs.DirEntry, err error) error {
			if err != nil {
				return nil
			}
			if d.IsDir() && d.Name() == "node_modules" {
				return filepath.SkipDir
			}
			if d.IsDir() || strings.HasSuffix(d.Name(), ".d.ts") || (!strings.HasSuffix(d.Name(), ".ts") && !strings.HasSuffix(d.Name(), ".tsx")) {
				return nil
			}
			raw, rErr := os.ReadFile(path)
			if rErr != nil {
				return nil
			}
			content := string(raw)
			rel, _ := filepath.Rel(root, path)
			lines := strings.Count(content, "\n") + 1
			if lines > limit {
				msg := fmt.Sprintf("%s: %d lines exceeds %d", rel, lines, limit)
				if enforce {
					*issues = append(*issues, msg)
				} else {
					*queued = append(*queued, msg)
				}
			}
			if enforce && svc.ServiceKey != "ms-platform" {
				auditEnforcedMfeFile(rel, content, ownPrefix, issues)
			}
			return nil
		})
	}
}

func auditEnforcedMfeFile(rel, content, ownPrefix string, issues *[]string) {
	isDom := strings.Contains(rel, "/frontend/domain/")
	isApp := strings.Contains(rel, "/frontend/application/")
	isPres := strings.Contains(rel, "/frontend/presentation/")
	if (isDom || isApp || isPres) && strings.Contains(content, "/api/v1/") {
		*issues = append(*issues, fmt.Sprintf("%s: non-infrastructure layer must not hardcode /api/v1/ routes", rel))
	}
	if (isDom || isApp || isPres) && strings.Contains(content, "fetch(") {
		*issues = append(*issues, fmt.Sprintf("%s: non-infrastructure layer calls fetch() directly", rel))
	}
	if isDom && (strings.Contains(content, "from 'react'") || strings.Contains(content, `from "react"`)) {
		*issues = append(*issues, fmt.Sprintf("%s: domain layer must not import react", rel))
	}
	for _, seg := range strings.Split(content, "/api/v1/")[1:] {
		toks := strings.FieldsFunc(seg, func(r rune) bool {
			return r == '\'' || r == '"' || r == '`' || r == '/' || r == '?' || r == ' ' || r == '\n'
		})
		if len(toks) > 0 && "/api/v1/"+toks[0] != ownPrefix {
			*issues = append(*issues, fmt.Sprintf("%s: cross-service API route %q violates boundary %q", rel, "/api/v1/"+toks[0], ownPrefix))
		}
	}
}

func auditCoreShellFrontend(root string, issues *[]string) {
	shellSrc := filepath.Join(root, "core", "frontend-shell", "src")
	_ = filepath.WalkDir(shellSrc, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() && d.Name() == "node_modules" {
			return filepath.SkipDir
		}
		if d.IsDir() || strings.HasSuffix(d.Name(), ".d.ts") || (!strings.HasSuffix(d.Name(), ".ts") && !strings.HasSuffix(d.Name(), ".tsx")) {
			return nil
		}
		raw, rErr := os.ReadFile(path)
		if rErr != nil {
			return nil
		}
		content := string(raw)
		rel, _ := filepath.Rel(root, path)
		if lines := strings.Count(content, "\n") + 1; lines > maxMfeTsLines {
			*issues = append(*issues, fmt.Sprintf("%s: %d lines exceeds %d", rel, lines, maxMfeTsLines))
		}
		isPres := strings.Contains(rel, "/src/presentation/")
		isDom := strings.Contains(rel, "/src/domain/")
		if isPres && strings.Contains(content, "/api/v1/") {
			*issues = append(*issues, fmt.Sprintf("%s: presentation layer must not hardcode /api/v1/ routes", rel))
		}
		if (isPres || isDom) && strings.Contains(content, "fetch(") {
			*issues = append(*issues, fmt.Sprintf("%s: non-infrastructure layer calls fetch() directly", rel))
		}
		if isDom && (strings.Contains(content, "from 'react'") || strings.Contains(content, `from "react"`)) {
			*issues = append(*issues, fmt.Sprintf("%s: domain layer must not import react", rel))
		}
		return nil
	})
}
