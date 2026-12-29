package application

import (
	"context"
	"ms-core/internal/domain"
	"ms-core/internal/platform/apperr"
	"ms-core/internal/platform/licensegate"
	"strings"
	"time"
)

func (s *CoreService) GetTenant(ctx context.Context, tenantID string) (*domain.Tenant, error) {
	cleanID := strings.TrimSpace(tenantID)
	now := time.Now()
	s.cacheMu.RLock()
	genBefore := s.cacheGen
	if hit, ok := s.tenantCache[cleanID]; ok && now.Before(hit.expiresAt) {
		cloned := hit.tenant.Clone()
		s.cacheMu.RUnlock()
		return cloned, nil
	}
	s.cacheMu.RUnlock()

	ten, err := s.repo.GetByID(ctx, cleanID)
	if err != nil {
		return nil, err
	}
	s.cacheMu.Lock()
	if s.cacheGen == genBefore {
		s.tenantCache[cleanID] = cachedTenant{
			tenant:    ten.Clone(),
			gen:       genBefore,
			expiresAt: time.Now().Add(tenantCacheTTL),
		}
	}
	s.cacheMu.Unlock()
	return ten.Clone(), nil
}

func (s *CoreService) ServiceDisplayName(serviceKey string) string {
	for _, m := range s.catalog.Catalog() {
		if m.ServiceKey == serviceKey {
			return m.DisplayName
		}
	}
	return serviceKey
}

func (s *CoreService) defaultSuperAdminTenant(ctx context.Context) (*domain.Tenant, error) {
	if ten, err := s.repo.GetByID(ctx, "demo-empresa"); err == nil && ten != nil {
		return ten.Clone(), nil
	}
	all, err := s.repo.List(ctx)
	if err != nil || len(all) == 0 {
		return nil, apperr.NotFound("No existen empresas registradas en el sistema")
	}
	return all[0].Clone(), nil
}

func (s *CoreService) RepairEmptyModuleTenants(ctx context.Context) error {
	tenants, err := s.repo.List(ctx)
	if err != nil {
		return err
	}
	cat := s.catalog.Catalog()
	for _, ten := range tenants {
		if len(ten.ActiveServices) > 0 && len(ten.ActiveModules) == 0 {
			svcs, mods, submods, feats := normalizeDefaultSubscriptions(cat, ten.ActiveServices, nil, nil, nil)
			ten.ActiveServices = svcs
			ten.ActiveModules = mods
			ten.ActiveSubmodules = submods
			ten.ActiveFeatures = feats
			ten.MonthlyCop = domain.CalculateSubscriptionCop(cat, ten.BusinessPreset, svcs)
			if err := s.repo.UpdateSubscriptions(ctx, ten); err != nil {
				return err
			}
			s.invalidateTenantCache(ten.TenantID)
			continue
		}
		changed := false
		if containsStr(ten.ActiveServices, "ms-comandas") && containsStr(ten.ActiveModules, "mapa_mesas") {
			for _, mk := range []string{"catalogo_mesas", "carta_servicios", "directorio_meseros", "historial_comandas"} {
				if !containsStr(ten.ActiveModules, mk) {
					ten.ActiveModules = append(ten.ActiveModules, mk)
					changed = true
				}
			}
			for _, smk := range []string{"configuracion_mesas", "catalogo_gastronomico", "plantilla_meseros", "auditoria_comandas"} {
				if ten.ActiveSubmodules != nil && !containsStr(ten.ActiveSubmodules, smk) {
					ten.ActiveSubmodules = append(ten.ActiveSubmodules, smk)
					changed = true
				}
			}
		}
		if containsStr(ten.ActiveServices, "ms-hoteleria") && containsStr(ten.ActiveModules, "recepcion_habitaciones") {
			if !containsStr(ten.ActiveModules, "historial_estadias") {
				ten.ActiveModules = append(ten.ActiveModules, "historial_estadias")
				changed = true
			}
			if ten.ActiveSubmodules != nil && !containsStr(ten.ActiveSubmodules, "auditoria_checkouts") {
				ten.ActiveSubmodules = append(ten.ActiveSubmodules, "auditoria_checkouts")
				changed = true
			}
		}
		if containsStr(ten.ActiveServices, "ms-reportes") && containsStr(ten.ActiveModules, "centro_reportes") {
			if !containsStr(ten.ActiveModules, "cortes_ejecutivos") {
				ten.ActiveModules = append(ten.ActiveModules, "cortes_ejecutivos")
				changed = true
			}
			if ten.ActiveSubmodules != nil && !containsStr(ten.ActiveSubmodules, "historial_cortes_gerenciales") {
				ten.ActiveSubmodules = append(ten.ActiveSubmodules, "historial_cortes_gerenciales")
				changed = true
			}
		}
		if containsStr(ten.ActiveServices, "ms-contabilidad") && containsStr(ten.ActiveModules, "comprobantes_puc") {
			for _, mk := range []string{"estados_financieros", "impuestos_retenciones", "exogena_ugpp", "planeacion_sanciones"} {
				if !containsStr(ten.ActiveModules, mk) {
					ten.ActiveModules = append(ten.ActiveModules, mk)
					changed = true
				}
			}
			for _, smk := range []string{"reportes_niif_libros", "liquidacion_tributaria_ret", "auditoria_exogena_ugpp", "simuladores_rst_sanciones"} {
				if ten.ActiveSubmodules != nil && !containsStr(ten.ActiveSubmodules, smk) {
					ten.ActiveSubmodules = append(ten.ActiveSubmodules, smk)
					changed = true
				}
			}
		}
		if !containsStr(ten.ActiveServices, "ms-taller") && containsStr(ten.ActiveModules, "facturas_taller") {
			filteredMods := make([]string, 0, len(ten.ActiveModules))
			for _, mk := range ten.ActiveModules {
				if mk != "facturas_taller" {
					filteredMods = append(filteredMods, mk)
				}
			}
			ten.ActiveModules = filteredMods
			if ten.ActiveSubmodules != nil {
				filteredSubs := make([]string, 0, len(ten.ActiveSubmodules))
				for _, sk := range ten.ActiveSubmodules {
					if sk != "liquidacion_automotriz" {
						filteredSubs = append(filteredSubs, sk)
					}
				}
				ten.ActiveSubmodules = filteredSubs
			}
			filteredFeats := make([]string, 0, len(ten.ActiveFeatures))
			for _, fk := range ten.ActiveFeatures {
				if fk != "asignar_mecanico" && fk != "factura_taller_pdf" {
					filteredFeats = append(filteredFeats, fk)
				}
			}
			ten.ActiveFeatures = filteredFeats
			changed = true
		}
		if changed {
			if err := s.repo.UpdateSubscriptions(ctx, ten); err != nil {
				return err
			}
			s.invalidateTenantCache(ten.TenantID)
		}
	}
	return nil
}

func resolvePresetServices(cat []licensegate.ServiceManifest, preset string) []string {
	if spec, ok := domain.FindPresetSpec(cat, preset); ok {
		return spec.IncludedServices
	}
	return nil
}

func resolveMissingSubmodulesIfNil(cat []licensegate.ServiceManifest, svcs, mods, submods []string) []string {
	if submods != nil {
		return submods
	}
	modSet := make(map[string]bool, len(mods))
	for _, mk := range mods {
		modSet[strings.TrimSpace(mk)] = true
	}
	svcSet := make(map[string]bool, len(svcs))
	for _, sk := range svcs {
		svcSet[strings.TrimSpace(sk)] = true
	}
	out := make([]string, 0)
	for _, svc := range cat {
		if !svcSet[svc.ServiceKey] {
			continue
		}
		for _, sm := range svc.Submodules {
			if sm.DependsOnModule == "" || modSet[sm.DependsOnModule] {
				out = append(out, sm.SubmoduleKey)
			}
		}
	}
	return out
}

func normalizeDefaultSubscriptions(cat []licensegate.ServiceManifest, svcs, mods, submods, feats []string) ([]string, []string, []string, []string) {
	var outSvcs []string
	if len(svcs) > 0 {
		outSvcs = dedupeStrings(svcs)
	} else {
		for _, s := range cat {
			outSvcs = append(outSvcs, s.ServiceKey)
		}
	}
	svcSet := make(map[string]bool, len(outSvcs))
	for _, sk := range outSvcs {
		svcSet[sk] = true
	}

	var outMods []string
	if len(mods) > 0 {
		outMods = dedupeStrings(mods)
	} else {
		for _, s := range cat {
			if !svcSet[s.ServiceKey] {
				continue
			}
			for _, m := range s.Modules {
				if m.ModuleKey == "facturas_taller" && !svcSet["ms-taller"] {
					continue
				}
				if m.DefaultActive {
					outMods = append(outMods, m.ModuleKey)
				}
			}
		}
	}
	modSet := make(map[string]bool, len(outMods))
	for _, mk := range outMods {
		modSet[mk] = true
	}

	var outSubmods []string
	if len(submods) > 0 {
		outSubmods = dedupeStrings(submods)
	} else {
		for _, s := range cat {
			if !svcSet[s.ServiceKey] {
				continue
			}
			for _, sm := range s.Submodules {
				if sm.DefaultActive && (sm.DependsOnModule == "" || modSet[sm.DependsOnModule]) {
					outSubmods = append(outSubmods, sm.SubmoduleKey)
				}
			}
		}
	}
	submodSet := make(map[string]bool, len(outSubmods))
	for _, sk := range outSubmods {
		submodSet[sk] = true
	}

	var outFeats []string
	if len(feats) > 0 {
		outFeats = dedupeStrings(feats)
	} else {
		for _, s := range cat {
			if !svcSet[s.ServiceKey] {
				continue
			}
			for _, f := range s.Features {
				if !f.DefaultActive || !modSet[f.DependsOnModule] {
					continue
				}
				if f.DependsOnSubmodule != "" && !submodSet[f.DependsOnSubmodule] {
					continue
				}
				outFeats = append(outFeats, f.FeatureKey)
			}
		}
	}
	return outSvcs, outMods, outSubmods, outFeats
}

func dedupeStrings(in []string) []string {
	seen := make(map[string]bool, len(in))
	out := make([]string, 0, len(in))
	for _, raw := range in {
		v := strings.TrimSpace(raw)
		if v == "" || seen[v] {
			continue
		}
		seen[v] = true
		out = append(out, v)
	}
	return out
}
