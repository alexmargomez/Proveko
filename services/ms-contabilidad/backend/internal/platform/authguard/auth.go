package authguard

import (
	"context"
	"strings"

	"ms-contabilidad/internal/domain"
)

type ctxKey struct{}

type TenantContext struct {
	TenantID         string   `json:"tenant_id"`
	DBName           string   `json:"db_name"`
	Username         string   `json:"username"`
	Role             string   `json:"role"`
	ActiveServices   []string `json:"active_services"`
	ActiveModules    []string `json:"active_modules"`
	ActiveSubmodules []string `json:"active_submodules"`
	ActiveFeatures   []string `json:"active_features"`
	IdempotencyKey   string   `json:"-"`
	RawPassport      string   `json:"-"`
	Exp              int64    `json:"exp"`
}

func WithContext(ctx context.Context, tc TenantContext) context.Context {
	tenantKey := strings.TrimSpace(tc.TenantID)
	if tenantKey == "" {
		tenantKey = strings.TrimSpace(tc.DBName)
	}
	ctx = domain.WithScope(ctx, domain.TenantScope{
		TenantID:         tenantKey,
		Actor:            tc.Username,
		Role:             tc.Role,
		ActiveServices:   tc.ActiveServices,
		ActiveModules:    tc.ActiveModules,
		ActiveSubmodules: tc.ActiveSubmodules,
		ActiveFeatures:   tc.ActiveFeatures,
		IdempotencyKey:   tc.IdempotencyKey,
	})
	return context.WithValue(ctx, ctxKey{}, tc)
}

func FromContext(ctx context.Context) TenantContext {
	if v, ok := ctx.Value(ctxKey{}).(TenantContext); ok {
		return v
	}
	return TenantContext{}
}

func ResolveDBName(ctx context.Context, tenantKey string) string {
	if db := strings.TrimSpace(FromContext(ctx).DBName); db != "" {
		return db
	}
	clean := strings.TrimSpace(tenantKey)
	if strings.HasPrefix(clean, "db_") {
		return clean
	}
	return "db_" + strings.ReplaceAll(strings.ToLower(clean), "-", "_")
}
