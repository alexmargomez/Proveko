package runtimeassets

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"strings"
)

func serviceRootDir() string {
	_, file, _, ok := runtime.Caller(0)
	if !ok {
		return "."
	}
	// file is <service>/backend/internal/platform/runtimeassets/loader.go
	return filepath.Clean(filepath.Join(filepath.Dir(file), "..", "..", "..", ".."))
}

func ManifestPath() string {
	if env := strings.TrimSpace(os.Getenv("MANIFEST_PATH")); env != "" {
		return env
	}
	candidates := []string{
		"/app/manifest.json",
		"manifest.json",
		"../manifest.json",
		filepath.Join(serviceRootDir(), "manifest.json"),
	}
	for _, c := range candidates {
		if st, err := os.Stat(c); err == nil && !st.IsDir() {
			return c
		}
	}
	return filepath.Join(serviceRootDir(), "manifest.json")
}

func PublicDir() string {
	for _, envKey := range []string{"PUBLIC_DIR", "LIVE_ASSETS_DIR", "LIVE_STATIC_DIR"} {
		if env := strings.TrimSpace(os.Getenv(envKey)); env != "" {
			return env
		}
	}
	candidates := []string{
		"/app/public",
		"public",
		"../public",
		filepath.Join(serviceRootDir(), "public"),
	}
	for _, c := range candidates {
		if st, err := os.Stat(c); err == nil && st.IsDir() {
			return c
		}
	}
	return filepath.Join(serviceRootDir(), "public")
}

func ManifestBytes() ([]byte, error) {
	raw, err := os.ReadFile(ManifestPath())
	if err != nil {
		return nil, fmt.Errorf("[ms-contabilidad] read manifest.json: %w", err)
	}
	return raw, nil
}

func PublicFile(filename string) ([]byte, string, error) {
	clean := filepath.Base(filename)
	raw, err := os.ReadFile(filepath.Join(PublicDir(), clean))
	if err != nil {
		return nil, "", fmt.Errorf("[ms-contabilidad] read public/%s: %w", clean, err)
	}
	return raw, ComputeETag(raw), nil
}

func ComputeETag(body []byte) string {
	sum := sha256.Sum256(body)
	return `"` + hex.EncodeToString(sum[:8]) + `"`
}
