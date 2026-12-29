package templates

import "fmt"

func MemoryRepoGo(spec ServiceSpec) string {
	return fmt.Sprintf(`package memory

import (
	"context"
	"fmt"
	"sync"

	"%s/internal/domain"
)

type Repository struct {
	mu      sync.RWMutex
	records map[string][]domain.Record
	seq     map[string]int
}

func NewRepository() *Repository {
	return &Repository{
		records: make(map[string][]domain.Record),
		seq:     make(map[string]int),
	}
}

func (r *Repository) List(_ context.Context, tenantID string) ([]domain.Record, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	src := r.records[tenantID]
	out := make([]domain.Record, len(src))
	copy(out, src)
	return out, nil
}

func (r *Repository) Create(_ context.Context, tenantID string, in domain.CreateRecordInput) (domain.Record, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.seq[tenantID]++
	n := r.seq[tenantID]
	rec, err := domain.NewRecord(fmt.Sprintf("rec-%%d", n), fmt.Sprintf("REC-%%04d", n), in)
	if err != nil {
		return domain.Record{}, err
	}
	r.records[tenantID] = append(r.records[tenantID], rec)
	return rec, nil
}
`, spec.ServiceKey)
}

func RouterGo(spec ServiceSpec) string {
	return fmt.Sprintf(`package httpadapter

import (
	"encoding/json"
	"errors"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"%s/internal/application"
	"%s/internal/domain"
)

type Handler struct {
	app          *application.Service
	publicDir    string
	manifestPath string
}

func NewHandler(app *application.Service, publicDir, manifestPath string) *Handler {
	return &Handler{app: app, publicDir: publicDir, manifestPath: manifestPath}
}

func (h *Handler) Router() http.Handler {
	r := chi.NewRouter()
	r.Use(middleware.Recoverer)

	health := func(w http.ResponseWriter, _ *http.Request) {
		writeJSON(w, http.StatusOK, map[string]any{"ok": true, "service": "%s"})
	}
	r.Get("/health", health)
	r.Get("%s/health", health)
	h.mountRoutes(r)
	r.Route("%s", h.mountRoutes)
	return r
}

func (h *Handler) mountRoutes(r chi.Router) {
	r.Get("/manifest", func(w http.ResponseWriter, _ *http.Request) {
		raw, err := os.ReadFile(h.manifestPath)
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]any{"ok": false, "error": "manifest not found"})
			return
		}
		w.Header().Set("Content-Type", "application/json; charset=utf-8")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(raw)
	})
	r.Get("/ui.js", func(w http.ResponseWriter, _ *http.Request) {
		raw, err := os.ReadFile(filepath.Join(h.publicDir, "ui.js"))
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]any{"ok": false, "error": "ui bundle not found"})
			return
		}
		w.Header().Set("Content-Type", "application/javascript; charset=utf-8")
		w.Header().Set("Cache-Control", "no-cache")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(raw)
	})
	r.Get("/all", func(w http.ResponseWriter, req *http.Request) {
		items, err := h.app.ListRecords(req.Context())
		if err != nil {
			writeDomainError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"ok": true, "records": items})
	})
	r.Post("/records", func(w http.ResponseWriter, req *http.Request) {
		var in domain.CreateRecordInput
		if err := json.NewDecoder(req.Body).Decode(&in); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": "invalid payload"})
			return
		}
		rec, err := h.app.CreateRecord(req.Context(), in)
		if err != nil {
			writeDomainError(w, err)
			return
		}
		writeJSON(w, http.StatusCreated, map[string]any{"ok": true, "record": rec})
	})
}

func writeDomainError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, domain.ErrUnauthorized):
		writeJSON(w, http.StatusUnauthorized, map[string]any{"ok": false, "error": err.Error()})
	case errors.Is(err, domain.ErrForbidden):
		writeJSON(w, http.StatusForbidden, map[string]any{"ok": false, "error": err.Error()})
	case errors.Is(err, domain.ErrValidation):
		writeJSON(w, http.StatusBadRequest, map[string]any{"ok": false, "error": err.Error()})
	default:
		writeJSON(w, http.StatusInternalServerError, map[string]any{"ok": false, "error": strings.TrimSpace(err.Error())})
	}
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
`, spec.ServiceKey, spec.ServiceKey, spec.ServiceKey, spec.APIPrefix, spec.APIPrefix)
}

func BootstrapContainerGo(spec ServiceSpec) string {
	return fmt.Sprintf(`package bootstrap

import (
	"net/http"
	"os"
	"strings"

	"%s/internal/application"
	httpadapter "%s/internal/infrastructure/http"
	"ms_PLACEHOLDER/internal/infrastructure/persistence/memory"
)

type Container struct {
	App     *application.Service
	Handler http.Handler
}

func NewContainer() *Container {
	repo := memory.NewRepository()
	app := application.NewService(repo)
	pubDir := strings.TrimSpace(os.Getenv("PUBLIC_DIR"))
	if pubDir == "" {
		pubDir = "/app/public"
	}
	manifestPath := strings.TrimSpace(os.Getenv("MANIFEST_PATH"))
	if manifestPath == "" {
		manifestPath = "/app/manifest.json"
	}
	h := httpadapter.NewHandler(app, pubDir, manifestPath)
	return &Container{App: app, Handler: h.Router()}
}
`, spec.ServiceKey, spec.ServiceKey)
}

func BootstrapTestGo(spec ServiceSpec) string {
	return fmt.Sprintf(`package bootstrap

import (
	"context"
	"testing"

	"%s/internal/domain"
)

func TestRecordLifecycle(t *testing.T) {
	c := NewContainer()
	ctx := domain.WithScope(context.Background(), domain.TenantScope{
		TenantID:      "tenant-test",
		Actor:         "admin",
		ActiveModules: []string{domain.ModuleMain},
	})
	created, err := c.App.CreateRecord(ctx, domain.CreateRecordInput{Name: "Registro Inicial"})
	if err != nil {
		t.Fatalf("create record: %%v", err)
	}
	if created.Code != "REC-0001" {
		t.Fatalf("expected REC-0001, got %%s", created.Code)
	}
	list, err := c.App.ListRecords(ctx)
	if err != nil || len(list) != 1 {
		t.Fatalf("expected 1 record, got %%d (err=%%v)", len(list), err)
	}
}
`, spec.ServiceKey)
}

func CmdMainGo(spec ServiceSpec) string {
	return fmt.Sprintf(`package main

import (
	"log"
	"net/http"
	"os"
	"strings"

	"%s/internal/bootstrap"
)

func main() {
	port := strings.TrimSpace(os.Getenv("PORT"))
	if port == "" {
		port = "%d"
	}
	c := bootstrap.NewContainer()
	log.Printf("[%s] listening on :%%s", port)
	if err := http.ListenAndServe(":"+port, c.Handler); err != nil {
		log.Fatalf("[%s] server error: %%v", err)
	}
}
`, spec.ServiceKey, spec.Port, spec.ServiceKey, spec.ServiceKey)
}
