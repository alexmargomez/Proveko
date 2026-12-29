package application

import (
	"context"

	"ms-admin/internal/domain"
	"ms-admin/internal/platform/apperr"
)

func (s *AdminService) ListScopedTenants(ctx context.Context, actor domain.ActorContext) (int, map[string]any, error) {
	if err := s.RequirePermission(actor, "empresas.ver"); err != nil {
		return 0, nil, err
	}
	status, payload, err := s.ForwardCore(ctx, "GET", "/api/v1/core/internal-admin/tenants", nil)
	if err != nil {
		return 0, nil, apperr.Upstream(err.Error())
	}
	if status < 400 {
		if rawList, ok := payload["tenants"].([]any); ok {
			filtered := make([]any, 0, len(rawList))
			for _, item := range rawList {
				if m, ok := item.(map[string]any); ok {
					tID, _ := m["tenantId"].(string)
					if actor.CanAccessTenant(tID) {
						filtered = append(filtered, m)
					}
				}
			}
			payload["tenants"] = filtered
		}
	}
	return status, payload, nil
}

func (s *AdminService) GetTenantDetail(ctx context.Context, actor domain.ActorContext, tenantID string) (int, map[string]any, error) {
	if err := s.RequirePermission(actor, "empresas.ver"); err != nil {
		return 0, nil, err
	}
	if err := s.RequireTenantScope(actor, tenantID); err != nil {
		return 0, nil, err
	}
	status, payload, err := s.ForwardCore(ctx, "GET", "/api/v1/core/internal-admin/tenants/"+tenantID, nil)
	if err != nil {
		return 0, nil, apperr.Upstream(err.Error())
	}
	if status < 400 {
		if meta, mErr := s.GetTenantMetadata(ctx, actor, tenantID); mErr == nil {
			payload["metadata"] = meta
		}
	}
	return status, payload, nil
}
