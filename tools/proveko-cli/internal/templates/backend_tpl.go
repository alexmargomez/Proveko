package templates

import "fmt"

type ServiceSpec struct {
	Slug       string
	ServiceKey string
	SchemaName string
	APIPrefix  string
	Title      string
	Category   string
	Icon       string
	Port       int
	Pascal     string
	ModuleKey  string
}

func Dockerfile(spec ServiceSpec) string {
	return fmt.Sprintf(`FROM node:20-alpine AS ui-builder
WORKDIR /src/frontend
COPY frontend/package.json ./
RUN npm install --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM golang:1.22-alpine AS api-builder
ENV CGO_ENABLED=0 GOOS=linux GOMAXPROCS=2 GOGC=75
WORKDIR /src/backend
COPY backend/go.mod backend/go.sum* ./
RUN go mod download
COPY backend/ ./
RUN go build -p 2 -trimpath -ldflags="-s -w" -o /out/api ./cmd/main.go

FROM alpine:3.20
RUN apk add --no-cache ca-certificates tzdata && adduser -D -u 10001 appuser
WORKDIR /app
COPY --from=api-builder /out/api /app/api
COPY --from=ui-builder /src/public /app/public
COPY manifest.json /app/manifest.json
USER appuser
EXPOSE %d
ENTRYPOINT ["/app/api"]
`, spec.Port)
}

func EnvExample(spec ServiceSpec) string {
	return fmt.Sprintf(`APP_ENV=development
SERVICE_NAME=%s
PORT=%d
GATEWAY_URL=http://core:4000
SERVICE_PUBLIC_URL=http://%s:%d
S2S_SHARED_KEY=change_me_64_char_s2s_mesh_shared_key_2026
DB_HOST=db
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=change_me_postgres_secret_2026
DB_SSLMODE=disable
PUBLIC_DIR=/app/public
MANIFEST_PATH=/app/manifest.json
ALLOWED_ORIGINS=http://localhost:4000,http://localhost:5173
`, spec.ServiceKey, spec.Port, spec.ServiceKey, spec.Port)
}

func ManifestJSON(spec ServiceSpec) string {
	return fmt.Sprintf(`{
  "serviceKey": "%s",
  "displayName": "%s",
  "icon": "%s",
  "apiPrefix": "%s",
  "uiBundlePath": "%s/ui.js",
  "bundleHash": "dev",
  "category": "%s",
  "summary": "Microservicio autónomo de %s.",
  "modules": [
    {
      "moduleKey": "%s",
      "displayName": "%s",
      "tabIcon": "%s",
      "defaultActive": true,
      "summary": "Operación principal de %s."
    }
  ],
  "submodules": [],
  "features": []
}
`, spec.ServiceKey, spec.Title, spec.Icon, spec.APIPrefix, spec.APIPrefix, spec.Category, spec.Title, spec.ModuleKey, spec.Title, spec.Icon, spec.Title)
}

func BackendGoMod(spec ServiceSpec) string {
	return fmt.Sprintf(`module %s

go 1.22

require (
	github.com/go-chi/chi/v5 v5.1.0
	github.com/jackc/pgx/v5 v5.7.1
)
`, spec.ServiceKey)
}

func MigrationEmbedGo() string {
	return `package migrations

import (
	"embed"
	"io/fs"
	"sort"
	"strings"
)

//go:embed *.sql
var FS embed.FS

type File struct {
	Version string
	SQL     string
}

func Files() ([]File, error) {
	entries, err := fs.ReadDir(FS, ".")
	if err != nil {
		return nil, err
	}
	files := make([]File, 0, len(entries))
	for _, e := range entries {
		if e.IsDir() || !strings.HasSuffix(e.Name(), ".sql") {
			continue
		}
		raw, rErr := FS.ReadFile(e.Name())
		if rErr != nil {
			return nil, rErr
		}
		files = append(files, File{
			Version: strings.TrimSuffix(e.Name(), ".sql"),
			SQL:     string(raw),
		})
	}
	sort.Slice(files, func(i, j int) bool { return files[i].Version < files[j].Version })
	return files, nil
}
`
}

func InitialSchemaSQL(spec ServiceSpec) string {
	return fmt.Sprintf(`CREATE SCHEMA IF NOT EXISTS %s;

CREATE TABLE IF NOT EXISTS %s.records (
	id VARCHAR(64) PRIMARY KEY,
	code VARCHAR(40) NOT NULL UNIQUE,
	name VARCHAR(180) NOT NULL,
	status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`, spec.SchemaName, spec.SchemaName)
}

func DomainScopeGo() string {
	return `package domain

import (
	"context"
	"errors"
	"strings"
)

type scopeCtxKey struct{}

var (
	ErrUnauthorized = errors.New("unauthorized tenant scope")
	ErrForbidden    = errors.New("module not active for tenant")
	ErrValidation   = errors.New("validation failed")
)

type TenantScope struct {
	TenantID         string
	Actor            string
	Role             string
	ActiveServices   []string
	ActiveModules    []string
	ActiveSubmodules []string
	ActiveFeatures   []string
	IdempotencyKey   string
}

func WithScope(ctx context.Context, scope TenantScope) context.Context {
	return context.WithValue(ctx, scopeCtxKey{}, scope)
}

func ScopeFromContext(ctx context.Context) (TenantScope, bool) {
	s, ok := ctx.Value(scopeCtxKey{}).(TenantScope)
	if !ok || strings.TrimSpace(s.TenantID) == "" {
		return TenantScope{}, false
	}
	return s, true
}

func (s TenantScope) HasModule(moduleKey string) bool {
	for _, m := range s.ActiveModules {
		if m == moduleKey {
			return true
		}
	}
	return false
}
`
}

func DomainEntitiesGo(spec ServiceSpec) string {
	return fmt.Sprintf(`package domain

import (
	"fmt"
	"strings"
	"time"
)

const ModuleMain = "%s"

type Record struct {
	ID        string    `+"`json:\"id\"`"+`
	Code      string    `+"`json:\"code\"`"+`
	Name      string    `+"`json:\"name\"`"+`
	Status    string    `+"`json:\"status\"`"+`
	CreatedAt time.Time `+"`json:\"createdAt\"`"+`
}

type CreateRecordInput struct {
	Name string `+"`json:\"name\"`"+`
}

func NewRecord(id, code string, in CreateRecordInput) (Record, error) {
	name := strings.TrimSpace(in.Name)
	if name == "" {
		return Record{}, fmt.Errorf("%%w: el nombre es obligatorio", ErrValidation)
	}
	return Record{
		ID:        strings.TrimSpace(id),
		Code:      strings.TrimSpace(code),
		Name:      name,
		Status:    "ACTIVE",
		CreatedAt: time.Now().UTC(),
	}, nil
}
`, spec.ModuleKey)
}

func DomainPortsGo() string {
	return `package domain

import "context"

type RecordRepository interface {
	List(ctx context.Context, tenantID string) ([]Record, error)
	Create(ctx context.Context, tenantID string, in CreateRecordInput) (Record, error)
}
`
}

func ApplicationServiceGo() string {
	return `package application

import (
	"context"

	"REPLACE_MODULE/internal/domain"
)

type Service struct {
	repo domain.RecordRepository
}

func NewService(repo domain.RecordRepository) *Service {
	return &Service{repo: repo}
}

func (s *Service) ListRecords(ctx context.Context) ([]domain.Record, error) {
	scope, ok := domain.ScopeFromContext(ctx)
	if !ok {
		return nil, domain.ErrUnauthorized
	}
	if !scope.HasModule(domain.ModuleMain) {
		return nil, domain.ErrForbidden
	}
	return s.repo.List(ctx, scope.TenantID)
}

func (s *Service) CreateRecord(ctx context.Context, in domain.CreateRecordInput) (domain.Record, error) {
	scope, ok := domain.ScopeFromContext(ctx)
	if !ok {
		return domain.Record{}, domain.ErrUnauthorized
	}
	if !scope.HasModule(domain.ModuleMain) {
		return domain.Record{}, domain.ErrForbidden
	}
	if _, err := domain.NewRecord("tmp", "REC-0", in); err != nil {
		return domain.Record{}, err
	}
	return s.repo.Create(ctx, scope.TenantID, in)
}
`
}
