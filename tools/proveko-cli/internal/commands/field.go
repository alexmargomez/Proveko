package commands

import (
	"errors"
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"io/fs"
	"path/filepath"
	"strings"

	"proveko-cli/internal/workspace"
)

func RunField(root string, args []string) error {
	var addMode, inspectMode bool
	var service, entity, table, column, sqlDef, goSpec, tsSpec string

	for i := 0; i < len(args); i++ {
		switch args[i] {
		case "--add":
			addMode = true
		case "--inspect":
			inspectMode = true
		case "--service":
			if i+1 < len(args) {
				i++
				service = strings.TrimSpace(args[i])
			}
		case "--entity":
			if i+1 < len(args) {
				i++
				entity = strings.TrimSpace(args[i])
			}
		case "--table":
			if i+1 < len(args) {
				i++
				table = workspace.NormalizeSlug(args[i])
			}
		case "--column":
			if i+1 < len(args) {
				i++
				column = workspace.NormalizeSlug(args[i])
			}
		case "--sql":
			if i+1 < len(args) {
				i++
				sqlDef = strings.TrimSpace(args[i])
			}
		case "--go":
			if i+1 < len(args) {
				i++
				goSpec = strings.TrimSpace(args[i])
			}
		case "--ts":
			if i+1 < len(args) {
				i++
				tsSpec = strings.TrimSpace(args[i])
			}
		}
	}

	if !addMode && !inspectMode {
		return errors.New("field requires --add or --inspect")
	}
	if service == "" || entity == "" || table == "" || column == "" {
		return errors.New("required flags: --service, --entity, --table, --column")
	}
	if !strings.HasPrefix(service, "ms-") {
		service = "ms-" + workspace.NormalizeSlug(service)
	}
	if sqlDef == "" {
		sqlDef = "TEXT NOT NULL DEFAULT ''"
	}

	migDir, schema, err := resolveMigrationTarget(root, service)
	if err != nil {
		return err
	}

	if addMode {
		fname, err := nextMigrationFilename(migDir, fmt.Sprintf("add_%s_%s", table, column))
		if err != nil {
			return err
		}
		sqlContent := fmt.Sprintf(
			"ALTER TABLE %s.%s ADD COLUMN IF NOT EXISTS %s %s;\n",
			schema, table, column, sqlDef,
		)
		fullMig := filepath.Join(migDir, fname)
		if err := workspace.WriteFile(fullMig, sqlContent); err != nil {
			return err
		}
		fmt.Printf("[ok] generated incremental SQL migration: %s\n", fullMig)
	}

	svcDir := filepath.Join(root, "services", service)
	goFieldName := column
	if parts := strings.SplitN(goSpec, ":", 2); len(parts) > 0 && parts[0] != "" {
		goFieldName = parts[0]
	}
	tsFieldName := column
	if parts := strings.SplitN(tsSpec, ":", 2); len(parts) > 0 && parts[0] != "" {
		tsFieldName = parts[0]
	}

	domainFile := findStructFile(filepath.Join(svcDir, "backend", "internal", "domain"), entity)
	pgDir := filepath.Join(svcDir, "backend", "internal", "infrastructure", "persistence", "postgres")
	memDir := filepath.Join(svcDir, "backend", "internal", "infrastructure", "persistence", "memory")
	feModels := filepath.Join(svcDir, "frontend", "domain", "models.ts")
	feMappers := filepath.Join(svcDir, "frontend", "infrastructure", "mappers.ts")

	fmt.Printf("\n5-Layer Field Mapping Checklist (%s -> %s.%s)\n", service, entity, column)
	fmt.Printf("  1. Go Domain Struct (%s): %s\n", goFieldName, emptyOr(domainFile, filepath.Join(svcDir, "backend/internal/domain/")))
	fmt.Printf("  2. Postgres Persistence (SELECT/INSERT/UPDATE %s.%s): %s\n", schema, table, pgDir)
	fmt.Printf("  3. Memory Persistence (Clone/Storage): %s\n", memDir)
	fmt.Printf("  4. Frontend Domain Model (%s): %s\n", tsFieldName, feModels)
	fmt.Printf("  5. Frontend Mapper (%s): %s\n", tsFieldName, feMappers)
	return nil
}

func findStructFile(dir, structName string) string {
	fset := token.NewFileSet()
	found := ""
	_ = filepath.WalkDir(dir, func(path string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || !strings.HasSuffix(d.Name(), ".go") || found != "" {
			return nil
		}
		f, pErr := parser.ParseFile(fset, path, nil, 0)
		if pErr != nil {
			return nil
		}
		ast.Inspect(f, func(n ast.Node) bool {
			ts, ok := n.(*ast.TypeSpec)
			if ok && ts.Name != nil && ts.Name.Name == structName {
				found = path
				return false
			}
			return true
		})
		return nil
	})
	return found
}

func emptyOr(v, fallback string) string {
	if strings.TrimSpace(v) == "" {
		return fallback + " (not yet defined)"
	}
	return v
}
