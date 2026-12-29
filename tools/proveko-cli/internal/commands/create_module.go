package commands

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"proveko-cli/internal/workspace"
)

func runCreateModule(root string, args []string) error {
	var modKey, svcKey, title, icon string
	for i := 0; i < len(args); i++ {
		switch args[i] {
		case "--module":
			if i+1 < len(args) {
				i++
				modKey = workspace.NormalizeSlug(args[i])
			}
		case "--service":
			if i+1 < len(args) {
				i++
				svcKey = strings.TrimSpace(args[i])
			}
		case "--title":
			if i+1 < len(args) {
				i++
				title = strings.TrimSpace(args[i])
			}
		case "--icon":
			if i+1 < len(args) {
				i++
				icon = strings.TrimSpace(args[i])
			}
		}
	}
	if modKey == "" || svcKey == "" {
		return errors.New("usage: proveko create --module \"<module_key>\" --service \"ms-<name>\" [--title \"...\"] [--icon \"...\"]")
	}
	if !strings.HasPrefix(svcKey, "ms-") {
		svcKey = "ms-" + workspace.NormalizeSlug(svcKey)
	}
	if title == "" {
		title = workspace.TitleFromSlug(modKey)
	}
	if icon == "" {
		icon = "📌"
	}

	svcDir := filepath.Join(root, "services", svcKey)
	manifestPath := filepath.Join(svcDir, "manifest.json")
	var manifest map[string]any
	if err := workspace.ReadJSONFile(manifestPath, &manifest); err != nil {
		return fmt.Errorf("read %s: %w", manifestPath, err)
	}

	modules, _ := manifest["modules"].([]any)
	for _, raw := range modules {
		if m, ok := raw.(map[string]any); ok && m["moduleKey"] == modKey {
			return fmt.Errorf("module %q already exists in %s/manifest.json", modKey, svcKey)
		}
	}
	newMod := map[string]any{
		"moduleKey":     modKey,
		"displayName":   title,
		"tabIcon":       icon,
		"defaultActive": true,
		"summary":       fmt.Sprintf("Operación del módulo %s.", title),
	}
	manifest["modules"] = append(modules, newMod)
	if err := workspace.WriteJSONFile(manifestPath, manifest); err != nil {
		return err
	}

	// Sync into core default_catalog.json if present
	catPath := workspace.DefaultCatalogPath(root)
	if _, err := os.Stat(catPath); err == nil {
		var catalog []map[string]any
		if rErr := workspace.ReadJSONFile(catPath, &catalog); rErr == nil {
			for i := range catalog {
				if catalog[i]["serviceKey"] == svcKey {
					existingMods, _ := catalog[i]["modules"].([]any)
					catalog[i]["modules"] = append(existingMods, newMod)
				}
			}
			_ = workspace.WriteJSONFile(catPath, catalog)
		}
	}

	pascal := workspace.PascalFromSlug(modKey)
	appFile := filepath.Join(svcDir, "backend", "internal", "application", modKey+"_usecases.go")
	if _, err := os.Stat(appFile); os.IsNotExist(err) {
		_ = workspace.WriteFile(appFile, fmt.Sprintf("package application\n\nconst Module%s = %q\n", pascal, modKey))
	}

	pageFile := filepath.Join(svcDir, "frontend", "presentation", "pages", pascal+"Page.tsx")
	if _, err := os.Stat(pageFile); os.IsNotExist(err) {
		pageSrc := fmt.Sprintf(`import React from 'react';
import { ModuleGate, PkLiveHeader } from '@platform/ui-sdk';

export const %sPage: React.FC = () => (
  <ModuleGate module="%s">
    <div className="pk-stack">
      <PkLiveHeader title="%s" subtitle="Módulo funcional estandarizado" />
    </div>
  </ModuleGate>
);
`, pascal, modKey, title)
		_ = workspace.WriteFile(pageFile, pageSrc)
	}

	fmt.Printf("[ok] registered module %q in %s (manifest, catalog, backend usecase stub, frontend page)\n", modKey, svcKey)
	return nil
}
