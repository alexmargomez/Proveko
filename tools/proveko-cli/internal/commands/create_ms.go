package commands

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"

	"proveko-cli/internal/templates"
	"proveko-cli/internal/workspace"
)

func runCreateMicroservice(root string, args []string) error {
	var rawName, title, category, icon string
	port := 0

	for i := 0; i < len(args); i++ {
		arg := args[i]
		switch arg {
		case "--microservice":
			if i+1 < len(args) {
				i++
				if args[i] == "new" && i+1 < len(args) {
					i++
					rawName = args[i]
				} else if args[i] != "new" {
					rawName = args[i]
				}
			}
		case "--title":
			if i+1 < len(args) {
				i++
				title = args[i]
			}
		case "--category":
			if i+1 < len(args) {
				i++
				category = args[i]
			}
		case "--icon":
			if i+1 < len(args) {
				i++
				icon = args[i]
			}
		case "--port":
			if i+1 < len(args) {
				i++
				p, err := strconv.Atoi(args[i])
				if err != nil || p < 1024 {
					return fmt.Errorf("invalid port %q", args[i])
				}
				port = p
			}
		default:
			if !strings.HasPrefix(arg, "-") && arg != "new" && rawName == "" {
				rawName = arg
			}
		}
	}

	slug := workspace.NormalizeSlug(rawName)
	if slug == "" {
		return errors.New("microservice name is required, e.g.: proveko create --microservice new \"api-publica\"")
	}
	if title == "" {
		title = workspace.TitleFromSlug(slug)
	}
	if category == "" {
		category = "Operaciones"
	}
	if icon == "" {
		icon = "📦"
	}
	if port == 0 {
		port = workspace.NextFreePort(root)
	}

	spec := templates.ServiceSpec{
		Slug:       slug,
		ServiceKey: "ms-" + slug,
		SchemaName: "ms_" + slug,
		APIPrefix:  "/api/v1/" + slug,
		Title:      title,
		Category:   category,
		Icon:       icon,
		Port:       port,
		Pascal:     workspace.PascalFromSlug(slug),
		ModuleKey:  slug + "_principal",
	}

	base := filepath.Join(root, "services", spec.ServiceKey)
	if _, err := os.Stat(base); err == nil {
		return fmt.Errorf("service directory already exists: %s", base)
	}

	sdkDTS := "declare module '@platform/ui-sdk' {}\n"
	if raw, err := os.ReadFile(filepath.Join(root, "services", "ms-platform", "frontend", "ui-sdk.d.ts")); err == nil {
		sdkDTS = string(raw)
	}

	appServiceSrc := strings.ReplaceAll(templates.ApplicationServiceGo(), "REPLACE_MODULE", spec.ServiceKey)
	bootstrapSrc := strings.ReplaceAll(templates.BootstrapContainerGo(spec), "ms_PLACEHOLDER", spec.ServiceKey)

	files := map[string]string{
		"manifest.json":                                                templates.ManifestJSON(spec),
		"Dockerfile":                                                   templates.Dockerfile(spec),
		".env.example":                                                 templates.EnvExample(spec),
		"public/ui.js":                                                 "export default function Placeholder(){return null;}\n",
		"backend/go.mod":                                               templates.BackendGoMod(spec),
		"backend/cmd/main.go":                                          templates.CmdMainGo(spec),
		"backend/migrations/embed.go":                                  templates.MigrationEmbedGo(),
		"backend/migrations/001_initial_schema.sql":                    templates.InitialSchemaSQL(spec),
		"backend/internal/domain/scope.go":                             templates.DomainScopeGo(),
		"backend/internal/domain/entities.go":                          templates.DomainEntitiesGo(spec),
		"backend/internal/domain/ports.go":                             templates.DomainPortsGo(),
		"backend/internal/application/service.go":                      appServiceSrc,
		"backend/internal/infrastructure/http/router.go":               templates.RouterGo(spec),
		"backend/internal/infrastructure/persistence/memory/repo.go":   templates.MemoryRepoGo(spec),
		"backend/internal/infrastructure/persistence/postgres/repo.go": fmt.Sprintf("package postgres\n\n// Persistence adapter placeholder for %s\n", spec.ServiceKey),
		"backend/internal/bootstrap/container.go":                      bootstrapSrc,
		"backend/internal/bootstrap/service_test.go":                   templates.BootstrapTestGo(spec),
		"frontend/package.json":                                        templates.FrontendPackageJSON(spec),
		"frontend/tsconfig.json":                                       templates.FrontendTsconfigJSON(),
		"frontend/sdk.d.ts":                                            sdkDTS,
		"frontend/index.tsx":                                           templates.FrontendIndexTSX(),
		"frontend/domain/models.ts":                                    templates.FrontendDomainModelsTS(),
		"frontend/domain/rules.ts":                                     templates.FrontendDomainRulesTS(),
		"frontend/domain/ports.ts":                                     templates.FrontendDomainPortsTS(),
		"frontend/application/actions.ts":                              templates.FrontendAppActionsTS(),
		"frontend/infrastructure/mappers.ts":                           templates.FrontendInfraMappersTS(),
		"frontend/infrastructure/httpRepository.ts":                    templates.FrontendInfraRepoTS(spec),
		"frontend/presentation/hooks/useServiceState.ts":               templates.FrontendHookTS(),
		"frontend/presentation/pages/MainPage.tsx":                     templates.FrontendMainPageTSX(spec),
	}

	for rel, content := range files {
		if err := workspace.WriteFile(filepath.Join(base, rel), content); err != nil {
			return err
		}
	}

	fmt.Printf("[ok] created canonical microservice services/%s (port=%d, schema=%s, api=%s)\n",
		spec.ServiceKey, spec.Port, spec.SchemaName, spec.APIPrefix)
	return nil
}
