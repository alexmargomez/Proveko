package commands

import (
	"os"
	"os/exec"
	"path/filepath"
	"testing"
)

func TestCreateMicroserviceCompilesAndPassesAudit(t *testing.T) {
	tmp := t.TempDir()
	if err := os.WriteFile(filepath.Join(tmp, "docker-compose.yml"), []byte("services:\n"), 0o644); err != nil {
		t.Fatalf("write compose: %v", err)
	}
	if err := os.MkdirAll(filepath.Join(tmp, "services"), 0o755); err != nil {
		t.Fatalf("mkdir services: %v", err)
	}

	if err := RunCreate(tmp, []string{"--microservice", "new", "api-publica", "--title", "API Pública"}); err != nil {
		t.Fatalf("RunCreate failed: %v", err)
	}

	svcDir := filepath.Join(tmp, "services", "ms-api_publica")
	if _, err := os.Stat(filepath.Join(svcDir, "manifest.json")); err != nil {
		t.Fatalf("missing manifest.json: %v", err)
	}

	// Copy go.sum from core or tidy so isolated test compiles offline from Go module cache
	backendDir := filepath.Join(svcDir, "backend")
	tidy := exec.Command("go", "mod", "tidy")
	tidy.Dir = backendDir
	tidy.Env = append(os.Environ(), "GOWORK=off")
	if out, err := tidy.CombinedOutput(); err != nil {
		t.Fatalf("go mod tidy on generated microservice failed: %v\n%s", err, string(out))
	}

	testCmd := exec.Command("go", "test", "-race", "-count=1", "./...")
	testCmd.Dir = backendDir
	testCmd.Env = append(os.Environ(), "GOWORK=off")
	if out, err := testCmd.CombinedOutput(); err != nil {
		t.Fatalf("go test on generated microservice failed: %v\n%s", err, string(out))
	}

	if err := RunAudit(tmp, []string{"--service", "ms-api_publica", "--strict-frontends"}); err != nil {
		t.Fatalf("generated microservice failed strict audit: %v", err)
	}
}
