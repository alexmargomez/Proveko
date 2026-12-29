package application

import (
	"context"
	"ms-core/internal/domain"
	"ms-core/internal/platform/apperr"
	"ms-core/internal/platform/authguard"
	"ms-core/internal/platform/licensegate"
	"ms-core/internal/platform/money"
	"strings"
	"time"
)

func (s *CoreService) SelfActivateCompanyModules(ctx context.Context, tc authguard.TenantContext, addSvcs, addMods, addSubs, addFeats []string) (*domain.Tenant, error) {
	tid, err := s.requireCompanyAdminOrSuper(tc, tc.TenantID)
	if err != nil {
		return nil, err
	}
	// Read directly from repo (bypassing short cache) to minimize lost-update window
	ten, err := s.repo.GetByID(ctx, tid)
	if err != nil {
		return nil, err
	}
	if err := rejectIfDemoMutation(tc, ten); err != nil {
		return nil, err
	}
	if len(dedupeStrings(addSvcs)) == 0 && len(dedupeStrings(addMods)) == 0 && len(dedupeStrings(addSubs)) == 0 && len(dedupeStrings(addFeats)) == 0 {
		return nil, apperr.Validation("Selecciona al menos un área o módulo adicional para activar")
	}

	cat := s.catalog.Catalog()
	oldSvcSet := toBoolSet(ten.ActiveServices)
	oldModSet := toBoolSet(ten.ActiveModules)
	oldSubSet := toBoolSet(ten.ActiveSubmodules)
	oldFeatSet := toBoolSet(ten.ActiveFeatures)

	mergedSvcs := dedupeStrings(append(append([]string{}, ten.ActiveServices...), addSvcs...))
	mergedMods := dedupeStrings(append(append([]string{}, ten.ActiveModules...), addMods...))
	mergedSubs := dedupeStrings(append(append([]string{}, ten.ActiveSubmodules...), addSubs...))
	mergedFeats := dedupeStrings(append(append([]string{}, ten.ActiveFeatures...), addFeats...))

	// Auto-include parent service/module/submodule when enabling a child capability
	for _, svc := range cat {
		for _, f := range svc.Features {
			if containsStr(mergedFeats, f.FeatureKey) && !oldFeatSet[f.FeatureKey] {
				mergedSvcs = append(mergedSvcs, svc.ServiceKey)
				if f.DependsOnModule != "" {
					mergedMods = append(mergedMods, f.DependsOnModule)
				}
				if f.DependsOnSubmodule != "" {
					mergedSubs = append(mergedSubs, f.DependsOnSubmodule)
				}
			}
		}
		for _, sm := range svc.Submodules {
			if containsStr(mergedSubs, sm.SubmoduleKey) && !oldSubSet[sm.SubmoduleKey] {
				mergedSvcs = append(mergedSvcs, svc.ServiceKey)
				if sm.DependsOnModule != "" {
					mergedMods = append(mergedMods, sm.DependsOnModule)
				}
			}
		}
		for _, m := range svc.Modules {
			if containsStr(mergedMods, m.ModuleKey) && !oldModSet[m.ModuleKey] {
				mergedSvcs = append(mergedSvcs, svc.ServiceKey)
			}
		}
	}
	mergedSvcs = dedupeStrings(mergedSvcs)
	mergedMods = dedupeStrings(mergedMods)
	mergedSubs = dedupeStrings(mergedSubs)

	for _, svc := range cat {
		isNewSvc := !oldSvcSet[svc.ServiceKey] && containsStr(mergedSvcs, svc.ServiceKey)
		if isNewSvc {
			for _, m := range svc.Modules {
				if m.ModuleKey == "facturas_taller" && !containsStr(mergedSvcs, "ms-taller") {
					continue
				}
				if m.DefaultActive {
					mergedMods = append(mergedMods, m.ModuleKey)
				}
			}
		}
	}
	if !oldSvcSet["ms-taller"] && containsStr(mergedSvcs, "ms-taller") && containsStr(mergedSvcs, "ms-facturacion") {
		mergedMods = append(mergedMods, "facturas_taller")
	}
	mergedMods = dedupeStrings(mergedMods)

	for _, svc := range cat {
		if !containsStr(mergedSvcs, svc.ServiceKey) {
			continue
		}
		for _, sm := range svc.Submodules {
			isParentNew := !oldModSet[sm.DependsOnModule] && containsStr(mergedMods, sm.DependsOnModule)
			if sm.DefaultActive && (isParentNew || !oldSvcSet[svc.ServiceKey]) {
				mergedSubs = append(mergedSubs, sm.SubmoduleKey)
			}
		}
	}
	mergedSubs = dedupeStrings(mergedSubs)

	for _, svc := range cat {
		if !containsStr(mergedSvcs, svc.ServiceKey) {
			continue
		}
		for _, f := range svc.Features {
			isParentNew := !oldModSet[f.DependsOnModule] && containsStr(mergedMods, f.DependsOnModule)
			if f.DefaultActive && isParentNew && (f.DependsOnSubmodule == "" || containsStr(mergedSubs, f.DependsOnSubmodule)) {
				mergedFeats = append(mergedFeats, f.FeatureKey)
			}
		}
	}
	mergedFeats = dedupeStrings(mergedFeats)

	deltaSvcs := diffSlice(mergedSvcs, oldSvcSet)
	deltaMods := diffSlice(mergedMods, oldModSet)
	deltaSubs := diffSlice(mergedSubs, oldSubSet)
	deltaFeats := diffSlice(mergedFeats, oldFeatSet)

	if len(deltaSvcs) == 0 && len(deltaMods) == 0 && len(deltaSubs) == 0 && len(deltaFeats) == 0 {
		return ten.Clone(), nil
	}

	if err := licensegate.ValidateSubscriptionState4(cat, mergedSvcs, mergedMods, mergedSubs, mergedFeats); err != nil {
		return nil, err
	}

	updated := ten.Clone()
	updated.ActiveServices = mergedSvcs
	updated.ActiveModules = mergedMods
	updated.ActiveSubmodules = mergedSubs
	updated.ActiveFeatures = mergedFeats
	updated.MonthlyCop = domain.CalculateSubscriptionCop(cat, updated.BusinessPreset, updated.ActiveServices)

	if err := s.repo.UpdateSubscriptions(ctx, updated); err != nil {
		return nil, err
	}
	s.invalidateTenantCache(tid)

	if err := s.repo.RecordActivationRequest(ctx, &domain.ModuleActivationRequest{
		RequestID:       money.NewID("act"),
		TenantID:        tid,
		CompanyName:     updated.CompanyName,
		RequestedBy:     tc.Username,
		AddedServices:   deltaSvcs,
		AddedModules:    deltaMods,
		AddedSubmodules: deltaSubs,
		AddedFeatures:   deltaFeats,
		MonthlyCopAfter: updated.MonthlyCop,
		Status:          "APLICADA",
		CreatedAt:       time.Now().UTC().Format(time.RFC3339),
	}); err != nil {
		return nil, err
	}

	return updated.Clone(), nil
}

func (s *CoreService) UpdateTenantQuotas(ctx context.Context, callerRole, targetTenantID string, maxUsersAllowed int) (*domain.Tenant, error) {
	if callerRole != domain.RoleSuperAdmin {
		return nil, apperr.Forbidden("Solo el administrador global puede ajustar cupos corporativos")
	}
	cleanID := strings.TrimSpace(targetTenantID)
	if maxUsersAllowed < 1 || maxUsersAllowed > 5000 {
		return nil, apperr.Validation("El cupo de usuarios debe estar entre 1 y 5000")
	}
	if err := s.repo.UpdateQuotas(ctx, cleanID, maxUsersAllowed); err != nil {
		return nil, err
	}
	s.invalidateTenantCache(cleanID)
	return s.GetTenant(ctx, cleanID)
}

func (s *CoreService) ListActivationRequests(ctx context.Context, tc authguard.TenantContext) ([]*domain.ModuleActivationRequest, error) {
	if tc.Role == domain.RoleSuperAdmin {
		return s.repo.ListActivationRequests(ctx, "")
	}
	if !tc.IsCompanyAdmin {
		return nil, apperr.Forbidden("Acceso restringido al administrador de la empresa")
	}
	return s.repo.ListActivationRequests(ctx, tc.TenantID)
}

func sanitizeUserPermissionsAgainstTenant(ten *domain.Tenant, isAdmin bool, svcs, mods []string) ([]string, []string) {
	if isAdmin {
		return []string{"*"}, []string{"*"}
	}
	tenSvcSet := toBoolSet(ten.ActiveServices)
	tenModSet := toBoolSet(ten.ActiveModules)

	outSvcs := make([]string, 0, len(svcs))
	for _, sk := range dedupeStrings(svcs) {
		if tenSvcSet[sk] {
			outSvcs = append(outSvcs, sk)
		}
	}
	outMods := make([]string, 0, len(mods))
	for _, mk := range dedupeStrings(mods) {
		if tenModSet[mk] {
			outMods = append(outMods, mk)
		}
	}
	return outSvcs, outMods
}

func toBoolSet(list []string) map[string]bool {
	m := make(map[string]bool, len(list))
	for _, v := range list {
		m[v] = true
	}
	return m
}

func diffSlice(merged []string, old map[string]bool) []string {
	out := make([]string, 0)
	for _, v := range merged {
		if !old[v] {
			out = append(out, v)
		}
	}
	return out
}

func containsStr(list []string, target string) bool {
	for _, v := range list {
		if v == target {
			return true
		}
	}
	return false
}
