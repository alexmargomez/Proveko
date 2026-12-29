package tests

import (
	"encoding/hex"
	"encoding/json"
	"go/parser"
	"go/token"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

var expectedServices = []string{
	"ms-facturacion",
	"ms-clientes",
	"ms-inventario",
	"ms-caja",
	"ms-comandas",
	"ms-hoteleria",
	"ms-taller",
	"ms-bascula",
	"ms-compras",
	"ms-agenda",
	"ms-taquilla",
	"ms-nomina",
	"ms-contabilidad",
	"ms-reportes",
	"ms-impresiones",
}

func repoRoot(t *testing.T) string {
	t.Helper()
	wd, err := os.Getwd()
	if err != nil {
		t.Fatalf("getwd: %v", err)
	}
	return filepath.Clean(filepath.Join(wd, ".."))
}

func TestHexagonalDependencyInversionAST(t *testing.T) {
	root := repoRoot(t)
	forbiddenInfraSubstrings := []string{
		"github.com/jackc/pgx",
		"database/sql",
		"github.com/go-chi/chi",
		"net/http",
		"html/template",
		"text/template",
		"encoding/csv",
		"golang.org/x/crypto/argon2",
		"google.golang.org/grpc",
		"/internal/platform/dbpool",
		"/internal/platform/gateway",
		"/internal/platform/httpx",
		"/internal/infrastructure/",
	}

	type target struct {
		owner   string
		modName string
		dir     string
		must    bool
		isCore  bool
	}
	targets := []target{
		{owner: "core", modName: "ms-core", dir: filepath.Join(root, "core", "backend", "internal", "domain"), must: true, isCore: true},
		{owner: "core", modName: "ms-core", dir: filepath.Join(root, "core", "backend", "internal", "application"), must: true, isCore: true},
		{owner: "ms-platform", modName: "ms-platform", dir: filepath.Join(root, "services", "ms-platform", "backend", "internal", "domain"), must: true},
		{owner: "ms-platform", modName: "ms-platform", dir: filepath.Join(root, "services", "ms-platform", "backend", "internal", "application"), must: true},
		{owner: "ms-admin", modName: "ms-admin", dir: filepath.Join(root, "services", "ms-admin", "backend", "internal", "domain"), must: true},
		{owner: "ms-admin", modName: "ms-admin", dir: filepath.Join(root, "services", "ms-admin", "backend", "internal", "application"), must: true},
	}
	for _, svc := range expectedServices {
		targets = append(targets,
			target{owner: svc, modName: svc, dir: filepath.Join(root, "services", svc, "backend", "internal", "domain"), must: true},
			target{owner: svc, modName: svc, dir: filepath.Join(root, "services", svc, "backend", "internal", "application"), must: true},
			target{owner: svc, modName: svc, dir: filepath.Join(root, "services", svc, "backend", "internal", "modules"), must: false},
		)
	}

	fset := token.NewFileSet()
	for _, tgt := range targets {
		info, err := os.Stat(tgt.dir)
		if err != nil || !info.IsDir() {
			if tgt.must {
				t.Errorf("[%s] missing required hexagonal layer directory: %s", tgt.owner, tgt.dir)
			}
			continue
		}

		goFileCount := 0
		err = filepath.WalkDir(tgt.dir, func(path string, d fs.DirEntry, walkErr error) error {
			if walkErr != nil {
				return walkErr
			}
			if d.IsDir() || !strings.HasSuffix(d.Name(), ".go") || strings.HasSuffix(d.Name(), "_test.go") {
				return nil
			}
			goFileCount++
			raw, _ := os.ReadFile(path)
			if !tgt.isCore && strings.Contains(string(raw), "DBName") {
				t.Errorf("[%s] physical DBName leak inside pure layer %s", tgt.owner, path)
			}
			astFile, parseErr := parser.ParseFile(fset, path, raw, parser.ImportsOnly)
			if parseErr != nil {
				t.Errorf("[%s] AST parse failed for %s: %v", tgt.owner, path, parseErr)
				return nil
			}
			for _, imp := range astFile.Imports {
				impPath := strings.Trim(imp.Path.Value, `"`)
				for _, bad := range forbiddenInfraSubstrings {
					if impPath == bad || strings.Contains(impPath, bad) {
						t.Errorf("[%s] DIP violation in %s: pure layer imports infrastructure package %q", tgt.owner, path, impPath)
					}
				}
				if !tgt.isCore && (strings.Contains(impPath, "/internal/platform/authguard") || strings.Contains(impPath, "/internal/platform/licensegate")) {
					t.Errorf("[%s] DIP violation in %s: pure layer imports transport/gate package %q", tgt.owner, path, impPath)
				}
				if strings.HasPrefix(impPath, "ms-") && !strings.HasPrefix(impPath, tgt.modName+"/") && impPath != tgt.modName {
					t.Errorf("[%s] cross-service import violation in %s: %q", tgt.owner, path, impPath)
				}
			}
			return nil
		})
		if err != nil {
			t.Errorf("[%s] walk error on %s: %v", tgt.owner, tgt.dir, err)
		}
		if tgt.must && goFileCount == 0 {
			t.Errorf("[%s] hexagonal layer %s contains zero Go source files", tgt.owner, tgt.dir)
		}
	}

	for _, svc := range expectedServices {
		memDir := filepath.Join(root, "services", svc, "backend", "internal", "infrastructure", "persistence", "memory")
		_ = filepath.WalkDir(memDir, func(path string, d fs.DirEntry, walkErr error) error {
			if walkErr != nil || d.IsDir() || !strings.HasSuffix(d.Name(), ".go") {
				return nil
			}
			astFile, parseErr := parser.ParseFile(fset, path, nil, parser.ImportsOnly)
			if parseErr != nil {
				t.Errorf("[%s] parse error in %s: %v", svc, path, parseErr)
				return nil
			}
			for _, imp := range astFile.Imports {
				impPath := strings.Trim(imp.Path.Value, `"`)
				if strings.Contains(impPath, "github.com/jackc/pgx") || strings.HasSuffix(impPath, "/internal/platform/sequences") {
					t.Errorf("[%s] memory adapter %s must remain SQL-free (use seqmem), found %q", svc, path, impPath)
				}
			}
			return nil
		})
	}
}

func TestStandardizedLineLimitsAndZeroEmbeddedUI(t *testing.T) {
	root := repoRoot(t)
	fset := token.NewFileSet()

	for _, dir := range []string{
		filepath.Join(root, "core"),
		filepath.Join(root, "services"),
		filepath.Join(root, "tools"),
	} {
		_ = filepath.WalkDir(dir, func(path string, d fs.DirEntry, err error) error {
			if err != nil {
				return nil
			}
			if d.IsDir() && (d.Name() == "node_modules" || d.Name() == ".git" || d.Name() == "public") {
				return filepath.SkipDir
			}
			if d.IsDir() || !strings.HasSuffix(d.Name(), ".go") || strings.HasSuffix(d.Name(), "_test.go") {
				return nil
			}
			raw, rErr := os.ReadFile(path)
			if rErr != nil {
				return nil
			}
			content := string(raw)
			if lines := strings.Count(content, "\n") + 1; lines > 450 {
				t.Errorf("Go file exceeds 450-line limit (%d lines): %s", lines, path)
			}
			for _, line := range strings.Split(content, "\n") {
				trim := strings.TrimSpace(line)
				if strings.HasPrefix(trim, "//go:embed ") {
					target := strings.TrimSpace(strings.TrimPrefix(trim, "//go:embed "))
					for _, suffix := range []string{".js", ".css", ".html", ".d.ts"} {
						if strings.HasSuffix(target, suffix) {
							t.Errorf("forbidden UI //go:embed directive %q in %s", trim, path)
						}
					}
					for _, dirTok := range []string{"ui_dist", "embed_dist", "assets/"} {
						if strings.Contains(target, dirTok) {
							t.Errorf("forbidden UI //go:embed directive %q in %s", trim, path)
						}
					}
				}
			}
			astFile, pErr := parser.ParseFile(fset, path, raw, parser.ImportsOnly)
			if pErr == nil {
				for _, imp := range astFile.Imports {
					impPath := strings.Trim(imp.Path.Value, `"`)
					if impPath == "html/template" || impPath == "text/template" {
						t.Errorf("forbidden server HTML template package %q in %s", impPath, path)
					}
				}
			}
			return nil
		})
	}

	sdkDir := filepath.Join(root, "services", "ms-platform", "frontend")
	_ = filepath.WalkDir(sdkDir, func(path string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || strings.HasSuffix(d.Name(), ".d.ts") {
			return nil
		}
		if !strings.HasSuffix(d.Name(), ".ts") && !strings.HasSuffix(d.Name(), ".tsx") {
			return nil
		}
		raw, rErr := os.ReadFile(path)
		if rErr != nil {
			return nil
		}
		if lines := strings.Count(string(raw), "\n") + 1; lines > 250 {
			t.Errorf("@platform/ui-sdk file exceeds 250-line limit (%d lines): %s", lines, path)
		}
		return nil
	})

	shellSrcDir := filepath.Join(root, "core", "frontend-shell", "src")
	_ = filepath.WalkDir(shellSrcDir, func(path string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || strings.HasSuffix(d.Name(), ".d.ts") {
			return nil
		}
		if !strings.HasSuffix(d.Name(), ".ts") && !strings.HasSuffix(d.Name(), ".tsx") {
			return nil
		}
		raw, rErr := os.ReadFile(path)
		if rErr != nil {
			return nil
		}
		content := string(raw)
		if lines := strings.Count(content, "\n") + 1; lines > 300 {
			t.Errorf("core/frontend-shell file exceeds 300-line limit (%d lines): %s", lines, path)
		}
		if strings.Contains(path, "/src/presentation/") && strings.Contains(content, "/api/v1/") {
			t.Errorf("core/frontend-shell presentation layer must not hardcode /api/v1/ routes: %s", path)
		}
		if strings.Contains(path, "/src/presentation/") && strings.Contains(content, "fetch(") {
			t.Errorf("core/frontend-shell presentation layer must not call fetch() directly: %s", path)
		}
		if strings.Contains(path, "/src/domain/") && (strings.Contains(content, "from 'react'") || strings.Contains(content, `from "react"`)) {
			t.Errorf("core/frontend-shell domain layer must remain React-free: %s", path)
		}
		return nil
	})

	canonicalFiles := []string{
		"index.tsx",
		"domain/models.ts",
		"domain/rules.ts",
		"domain/ports.ts",
		"application/actions.ts",
		"infrastructure/mappers.ts",
		"infrastructure/httpRepository.ts",
	}
	for _, svc := range expectedServices {
		feDir := filepath.Join(root, "services", svc, "frontend")
		for _, req := range canonicalFiles {
			if _, statErr := os.Stat(filepath.Join(feDir, req)); statErr != nil {
				t.Errorf("[%s] missing required canonical hexagonal frontend file: %s", svc, req)
			}
		}
		ownPrefix := "/api/v1/" + strings.TrimPrefix(svc, "ms-")
		_ = filepath.WalkDir(feDir, func(path string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() || strings.HasSuffix(d.Name(), ".d.ts") {
				return nil
			}
			if !strings.HasSuffix(d.Name(), ".ts") && !strings.HasSuffix(d.Name(), ".tsx") {
				return nil
			}
			raw, rErr := os.ReadFile(path)
			if rErr != nil {
				return nil
			}
			content := string(raw)
			if lines := strings.Count(content, "\n") + 1; lines > 300 {
				t.Errorf("[%s] frontend file exceeds 300-line limit (%d lines): %s", svc, lines, path)
			}
			isDom := strings.Contains(path, "/frontend/domain/")
			isApp := strings.Contains(path, "/frontend/application/")
			isPres := strings.Contains(path, "/frontend/presentation/")
			if (isDom || isApp || isPres) && strings.Contains(content, "/api/v1/") {
				t.Errorf("[%s] non-infrastructure layer hardcodes /api/v1/ route: %s", svc, path)
			}
			if (isDom || isApp || isPres) && strings.Contains(content, "fetch(") {
				t.Errorf("[%s] non-infrastructure layer calls fetch() directly: %s", svc, path)
			}
			if isDom && (strings.Contains(content, "from 'react'") || strings.Contains(content, `from "react"`)) {
				t.Errorf("[%s] domain layer must remain React-free: %s", svc, path)
			}
			for _, seg := range strings.Split(content, "/api/v1/")[1:] {
				toks := strings.FieldsFunc(seg, func(r rune) bool {
					return r == '\'' || r == '"' || r == '`' || r == '/' || r == '?' || r == ' ' || r == '\n'
				})
				if len(toks) > 0 && "/api/v1/"+toks[0] != ownPrefix {
					t.Errorf("[%s] cross-service API route %q violates boundary %q in %s", svc, "/api/v1/"+toks[0], ownPrefix, path)
				}
			}
			return nil
		})
	}

	impBundle, err := os.ReadFile(filepath.Join(root, "services", "ms-impresiones", "public", "ui.js"))
	if err != nil {
		t.Fatalf("read ms-impresiones public/ui.js: %v", err)
	}
	impText := string(impBundle)
	if !strings.Contains(impText, "capabilities") || !strings.Contains(impText, "document_print") {
		t.Errorf("services/ms-impresiones/public/ui.js must export federated capabilities.document_print")
	}
}

func TestShareNothingAutonomyZeroReplaceAndIsolatedTempBuild(t *testing.T) {
	root := repoRoot(t)

	allGoModDirs := []struct {
		dir      string
		expected string
	}{
		{filepath.Join(root, "core", "backend"), "module ms-core"},
		{filepath.Join(root, "services", "ms-platform", "backend"), "module ms-platform"},
		{filepath.Join(root, "services", "ms-admin", "backend"), "module ms-admin"},
	}
	for _, svc := range expectedServices {
		allGoModDirs = append(allGoModDirs, struct {
			dir      string
			expected string
		}{filepath.Join(root, "services", svc, "backend"), "module " + svc})
	}

	for _, mod := range allGoModDirs {
		raw, err := os.ReadFile(filepath.Join(mod.dir, "go.mod"))
		if err != nil {
			t.Fatalf("missing go.mod in %s: %v", mod.dir, err)
		}
		text := string(raw)
		if !strings.Contains(text, mod.expected) {
			t.Errorf("%s/go.mod expected %q, got:\n%s", mod.dir, mod.expected, text)
		}
		if strings.Contains(text, "replace ") || strings.Contains(text, "../") {
			t.Errorf("Share-Nothing violation in %s/go.mod: replace or parent relative path is forbidden:\n%s", mod.dir, text)
		}
	}

	fset := token.NewFileSet()
	for _, svc := range expectedServices {
		svcDir := filepath.Join(root, "services", svc)
		requiredFiles := []string{
			"backend/go.mod",
			"Dockerfile",
			".env.example",
			"manifest.json",
			"backend/migrations/001_initial_schema.sql",
			"public/ui.js",
			"frontend/package.json",
			"frontend/sdk.d.ts",
		}
		for _, rel := range requiredFiles {
			full := filepath.Join(svcDir, rel)
			st, err := os.Stat(full)
			if err != nil || st.Size() == 0 {
				t.Errorf("[%s] missing or empty required artifact: %s", svc, rel)
			}
		}

		envRaw, err := os.ReadFile(filepath.Join(svcDir, ".env.example"))
		if err == nil {
			envText := string(envRaw)
			if !strings.Contains(envText, "GATEWAY_URL=") {
				t.Errorf("[%s] .env.example must declare GATEWAY_URL", svc)
			}
			if strings.Contains(envText, "GRPC") {
				t.Errorf("[%s] .env.example must not declare secondary gRPC variables", svc)
			}
		}

		pkgJSONRaw, err := os.ReadFile(filepath.Join(svcDir, "frontend", "package.json"))
		if err == nil && strings.Contains(string(pkgJSONRaw), "../../") {
			t.Errorf("[%s] frontend/package.json must not reference folders outside microservice root: %s", svc, string(pkgJSONRaw))
		}

		manifestRaw, err := os.ReadFile(filepath.Join(svcDir, "manifest.json"))
		if err == nil {
			var mf struct {
				ServiceKey string `json:"serviceKey"`
				BundleHash string `json:"bundleHash"`
			}
			if jsonErr := json.Unmarshal(manifestRaw, &mf); jsonErr != nil {
				t.Errorf("[%s] invalid manifest.json: %v", svc, jsonErr)
			} else if mf.ServiceKey != svc || strings.TrimSpace(mf.BundleHash) == "" {
				t.Errorf("[%s] invalid manifest metadata: %+v", svc, mf)
			}
		}

		for _, adapter := range []string{"postgres", "memory"} {
			adapterDir := filepath.Join(svcDir, "backend", "internal", "infrastructure", "persistence", adapter)
			if st, statErr := os.Stat(adapterDir); statErr != nil || !st.IsDir() {
				t.Errorf("[%s] missing Liskov persistence adapter directory: %s", svc, adapter)
			}
		}

		_ = filepath.WalkDir(filepath.Join(svcDir, "backend"), func(path string, d fs.DirEntry, walkErr error) error {
			if walkErr != nil || d.IsDir() || !strings.HasSuffix(d.Name(), ".go") {
				return nil
			}
			astFile, parseErr := parser.ParseFile(fset, path, nil, parser.ImportsOnly)
			if parseErr != nil {
				t.Errorf("[%s] parse error in %s: %v", svc, path, parseErr)
				return nil
			}
			for _, imp := range astFile.Imports {
				impPath := strings.Trim(imp.Path.Value, `"`)
				if strings.HasPrefix(impPath, "ms-") && impPath != svc && !strings.HasPrefix(impPath, svc+"/") {
					t.Errorf("[%s] cross-module Go import in %s: %q", svc, path, impPath)
				}
			}
			return nil
		})
	}

	domainLeakTokens := []string{
		"ScaleTicket",
		"CargoRoute",
		"HotelRoom",
		"DiningTable",
		"WorkOrder",
		"PucAccount",
		"GlobalEntityDialogs",
		"openQuickDialog",
		"useProveko",
	}
	for _, sharedDir := range []string{
		filepath.Join(root, "pkg"),
		filepath.Join(root, "services", "ms-platform", "frontend"),
	} {
		_ = filepath.WalkDir(sharedDir, func(path string, d fs.DirEntry, walkErr error) error {
			if walkErr != nil || d.IsDir() {
				return nil
			}
			raw, readErr := os.ReadFile(path)
			if readErr != nil {
				return nil
			}
			content := string(raw)
			for _, tok := range domainLeakTokens {
				if strings.Contains(content, tok) {
					t.Errorf("business domain leak %q found in standardized SDK file %s", tok, path)
				}
			}
			return nil
		})
	}

	isolatedServerRoot := t.TempDir()
	for _, sample := range []struct {
		name   string
		srcDir string
	}{
		{name: "isolated-core", srcDir: filepath.Join(root, "core")},
		{name: "isolated-ms-platform", srcDir: filepath.Join(root, "services", "ms-platform")},
		{name: "isolated-ms-facturacion", srcDir: filepath.Join(root, "services", "ms-facturacion")},
	} {
		dstDir := filepath.Join(isolatedServerRoot, sample.name)
		if err := copyDirectoryForIsolation(sample.srcDir, dstDir); err != nil {
			t.Fatalf("copy %s to isolated temp dir: %v", sample.name, err)
		}
		outBin := filepath.Join(dstDir, "standalone.bin")
		cmd := exec.Command("go", "build", "-o", outBin, "./cmd/main.go")
		cmd.Dir = filepath.Join(dstDir, "backend")
		cmd.Env = append(os.Environ(), "GOWORK=off", "CGO_ENABLED=0")
		if out, err := cmd.CombinedOutput(); err != nil {
			t.Fatalf("isolated standalone build failed for %s outside repository: %v\n%s", sample.name, err, string(out))
		}
	}
}

func copyDirectoryForIsolation(src, dst string) error {
	return filepath.WalkDir(src, func(path string, d fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.IsDir() && (d.Name() == "node_modules" || d.Name() == ".git") {
			return filepath.SkipDir
		}
		rel, err := filepath.Rel(src, path)
		if err != nil {
			return err
		}
		target := filepath.Join(dst, rel)
		if d.IsDir() {
			return os.MkdirAll(target, 0o755)
		}
		data, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		return os.WriteFile(target, data, 0o644)
	})
}

func decodeHexTokens(hexItems []string) []string {
	out := make([]string, 0, len(hexItems))
	for _, h := range hexItems {
		b, err := hex.DecodeString(h)
		if err == nil {
			out = append(out, strings.ToLower(string(b)))
		}
	}
	return out
}

func TestCorporateHygieneZeroInternalReferencesAndZeroFakeDomain(t *testing.T) {
	root := repoRoot(t)
	forbidden := decodeHexTokens([]string{
		"616c65786d6172",
		"616c70616e656c",
		"68635f76657273696f6e32",
		"6669786d6f746f72",
		"6170695f736d",
		"7a617061746f717565616e646f",
		"73696e20646570656e646572206465206961",
		"70617261206465736172726f6c6c61646f7265732068756d616e6f",
		"70726f76656b6f2e636f6d",
	})

	err := filepath.WalkDir(root, func(path string, d fs.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if d.IsDir() {
			switch d.Name() {
			case ".git", "node_modules", "embed_dist", "ui_dist", "public":
				return filepath.SkipDir
			}
			return nil
		}
		if d.Name() == "proveko" {
			return nil
		}
		raw, readErr := os.ReadFile(path)
		if readErr != nil {
			return nil
		}
		lower := strings.ToLower(string(raw))
		for _, tok := range forbidden {
			if strings.Contains(lower, tok) {
				t.Errorf("forbidden internal or nonexistent domain token %q detected in %s", tok, path)
			}
		}
		return nil
	})
	if err != nil {
		t.Fatalf("walk repo root: %v", err)
	}
}
