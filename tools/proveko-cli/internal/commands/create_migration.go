package commands

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"

	"proveko-cli/internal/workspace"
)

var migPrefixRe = regexp.MustCompile(`^(\d+)_`)

func runCreateMigration(root string, args []string) error {
	var desc, service string
	for i := 0; i < len(args); i++ {
		switch args[i] {
		case "--migration":
			if i+1 < len(args) {
				i++
				desc = workspace.NormalizeSlug(args[i])
			}
		case "--service":
			if i+1 < len(args) {
				i++
				service = strings.TrimSpace(args[i])
			}
		}
	}
	if desc == "" || service == "" {
		return errors.New("usage: proveko create --migration \"<description>\" --service \"ms-<name>|core\"")
	}
	migDir, schema, err := resolveMigrationTarget(root, service)
	if err != nil {
		return err
	}
	filename, err := nextMigrationFilename(migDir, desc)
	if err != nil {
		return err
	}
	content := fmt.Sprintf("-- Incremental migration for %s (schema: %s)\nCREATE SCHEMA IF NOT EXISTS %s;\n\n", service, schema, schema)
	fullPath := filepath.Join(migDir, filename)
	if err := workspace.WriteFile(fullPath, content); err != nil {
		return err
	}
	fmt.Printf("[ok] created incremental migration %s\n", fullPath)
	return nil
}

func resolveMigrationTarget(root, service string) (string, string, error) {
	if service == "core" || service == "ms-core" {
		dir := filepath.Join(root, "core", "backend", "migrations")
		if _, err := os.Stat(dir); os.IsNotExist(err) {
			dir = filepath.Join(root, "core", "migrations")
		}
		return dir, detectSchemaInDir(dir, "core_control"), nil
	}
	if !strings.HasPrefix(service, "ms-") {
		service = "ms-" + workspace.NormalizeSlug(service)
	}
	slug := strings.TrimPrefix(service, "ms-")
	dir := filepath.Join(root, "services", service, "backend", "migrations")
	if _, err := os.Stat(dir); os.IsNotExist(err) {
		legacy := filepath.Join(root, "services", service, "migrations")
		if _, lErr := os.Stat(legacy); lErr == nil {
			dir = legacy
		}
	}
	return dir, detectSchemaInDir(dir, "ms_"+strings.ReplaceAll(slug, "-", "_")), nil
}

var schemaDetectRe = regexp.MustCompile(`(?i)CREATE\s+SCHEMA\s+IF\s+NOT\s+EXISTS\s+([a-z][a-z0-9_]+)`)

func detectSchemaInDir(dir, fallback string) string {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return fallback
	}
	for _, e := range entries {
		if e.IsDir() || !strings.HasSuffix(e.Name(), ".sql") {
			continue
		}
		raw, rErr := os.ReadFile(filepath.Join(dir, e.Name()))
		if rErr != nil {
			continue
		}
		if m := schemaDetectRe.FindStringSubmatch(string(raw)); len(m) == 2 {
			return strings.ToLower(m[1])
		}
	}
	return fallback
}

func nextMigrationFilename(migDir, desc string) (string, error) {
	maxNum := 0
	entries, err := os.ReadDir(migDir)
	if err != nil && !os.IsNotExist(err) {
		return "", err
	}
	for _, e := range entries {
		if e.IsDir() || !strings.HasSuffix(e.Name(), ".sql") {
			continue
		}
		if m := migPrefixRe.FindStringSubmatch(e.Name()); len(m) == 2 {
			if n, convErr := strconv.Atoi(m[1]); convErr == nil && n > maxNum {
				maxNum = n
			}
		}
	}
	return fmt.Sprintf("%03d_%s.sql", maxNum+1, desc), nil
}
