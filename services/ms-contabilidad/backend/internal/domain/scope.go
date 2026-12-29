package domain

import (
	"context"
	"strings"

	"ms-contabilidad/internal/platform/apperr"
)

type scopeCtxKey struct{}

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

func ScopeFromContext(ctx context.Context) TenantScope {
	if v, ok := ctx.Value(scopeCtxKey{}).(TenantScope); ok {
		return v
	}
	return TenantScope{}
}

func HasService(ctx context.Context, serviceKey string) bool {
	return containsScopeToken(ScopeFromContext(ctx).ActiveServices, serviceKey)
}

func HasModule(ctx context.Context, moduleKey string) bool {
	return containsScopeToken(ScopeFromContext(ctx).ActiveModules, moduleKey)
}

func HasSubmodule(ctx context.Context, requiredModule, submoduleKey string) bool {
	sc := ScopeFromContext(ctx)
	if requiredModule != "" && !containsScopeToken(sc.ActiveModules, requiredModule) {
		return false
	}
	if sc.ActiveSubmodules == nil {
		return true
	}
	return containsScopeToken(sc.ActiveSubmodules, submoduleKey)
}

func HasFeature(ctx context.Context, requiredModule, featureKey string) bool {
	sc := ScopeFromContext(ctx)
	if requiredModule != "" && !containsScopeToken(sc.ActiveModules, requiredModule) {
		return false
	}
	return containsScopeToken(sc.ActiveFeatures, featureKey)
}

func CheckModule(ctx context.Context, moduleKey string) error {
	if !HasModule(ctx, moduleKey) {
		return apperr.Forbidden("El módulo " + moduleKey + " no está activo en la suscripción de esta empresa")
	}
	return nil
}

func CheckSubmodule(ctx context.Context, requiredModule, submoduleKey string) error {
	if !HasSubmodule(ctx, requiredModule, submoduleKey) {
		return apperr.Forbidden("El submódulo " + submoduleKey + " no está activo en la suscripción de esta empresa")
	}
	return nil
}

func CheckFeature(ctx context.Context, requiredModule, featureKey string) error {
	if !HasFeature(ctx, requiredModule, featureKey) {
		return apperr.Forbidden("La funcionalidad " + featureKey + " no está activa en la suscripción de esta empresa")
	}
	return nil
}

func containsScopeToken(list []string, target string) bool {
	clean := strings.TrimSpace(target)
	for _, item := range list {
		if item == clean {
			return true
		}
	}
	return false
}
