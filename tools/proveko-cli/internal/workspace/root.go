package workspace

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
)

var nonIdentRe = regexp.MustCompile(`[^a-z0-9_]+`)

type ServiceInfo struct {
	ServiceKey  string
	Dir         string
	BackendDir  string
	FrontendDir string
	SchemaName  string
	APIPrefix   string
	HasFrontend bool
}

func DetectRoot() (string, error) {
	wd, err := os.Getwd()
	if err != nil {
		return "", err
	}
	cur := wd
	for i := 0; i < 8; i++ {
		if fileExists(filepath.Join(cur, "docker-compose.yml")) && dirExists(filepath.Join(cur, "services")) {
			return cur, nil
		}
		parent := filepath.Dir(cur)
		if parent == cur {
			break
		}
		cur = parent
	}
	return "", errors.New("could not locate workspace root containing docker-compose.yml and services/")
}

func NormalizeSlug(raw string) string {
	s := strings.ToLower(strings.TrimSpace(raw))
	s = strings.TrimPrefix(s, "ms-")
	s = strings.ReplaceAll(s, "-", "_")
	s = strings.ReplaceAll(s, " ", "_")
	s = nonIdentRe.ReplaceAllString(s, "_")
	s = strings.Trim(s, "_")
	return s
}

func TitleFromSlug(slug string) string {
	parts := strings.Split(slug, "_")
	for i, p := range parts {
		if len(p) > 0 {
			parts[i] = strings.ToUpper(p[:1]) + p[1:]
		}
	}
	return strings.Join(parts, " ")
}

func PascalFromSlug(slug string) string {
	parts := strings.Split(slug, "_")
	for i, p := range parts {
		if len(p) > 0 {
			parts[i] = strings.ToUpper(p[:1]) + p[1:]
		}
	}
	return strings.Join(parts, "")
}

func ListServices(root string) ([]ServiceInfo, error) {
	entries, err := os.ReadDir(filepath.Join(root, "services"))
	if err != nil {
		return nil, err
	}
	out := make([]ServiceInfo, 0, len(entries))
	for _, e := range entries {
		if !e.IsDir() || !strings.HasPrefix(e.Name(), "ms-") {
			continue
		}
		svcDir := filepath.Join(root, "services", e.Name())
		slug := strings.TrimPrefix(e.Name(), "ms-")
		feDir := filepath.Join(svcDir, "frontend")
		out = append(out, ServiceInfo{
			ServiceKey:  e.Name(),
			Dir:         svcDir,
			BackendDir:  filepath.Join(svcDir, "backend"),
			FrontendDir: feDir,
			SchemaName:  "ms_" + strings.ReplaceAll(slug, "-", "_"),
			APIPrefix:   "/api/v1/" + slug,
			HasFrontend: dirExists(feDir),
		})
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ServiceKey < out[j].ServiceKey })
	return out, nil
}

func NextFreePort(root string) int {
	maxPort := 4116
	services, _ := ListServices(root)
	for _, svc := range services {
		raw, err := os.ReadFile(filepath.Join(svc.Dir, ".env.example"))
		if err != nil {
			continue
		}
		for _, line := range strings.Split(string(raw), "\n") {
			line = strings.TrimSpace(line)
			if strings.HasPrefix(line, "PORT=") {
				if p, convErr := strconv.Atoi(strings.TrimPrefix(line, "PORT=")); convErr == nil && p > maxPort {
					maxPort = p
				}
			}
		}
	}
	return maxPort + 1
}

func DefaultCatalogPath(root string) string {
	candidate := filepath.Join(root, "core", "backend", "internal", "infrastructure", "catalog", "default_catalog.json")
	if fileExists(candidate) {
		return candidate
	}
	return filepath.Join(root, "core", "internal", "infrastructure", "catalog", "default_catalog.json")
}

func ReadJSONFile(path string, dst any) error {
	raw, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	return json.Unmarshal(raw, dst)
}

func WriteJSONFile(path string, v any) error {
	raw, err := json.MarshalIndent(v, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(path, append(raw, '\n'), 0o644)
}

func WriteFile(path, content string) error {
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return fmt.Errorf("mkdir %s: %w", filepath.Dir(path), err)
	}
	return os.WriteFile(path, []byte(content), 0o644)
}

func fileExists(p string) bool {
	st, err := os.Stat(p)
	return err == nil && !st.IsDir()
}

func dirExists(p string) bool {
	st, err := os.Stat(p)
	return err == nil && st.IsDir()
}
