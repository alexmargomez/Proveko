package domain

import (
	"ms-core/internal/platform/licensegate"
	"strings"
)

func ComputeEffectiveLicense(tenant *Tenant, user *TenantUser, callerRole string, cat []licensegate.ServiceManifest) EffectiveLicense {
	if tenant == nil {
		return EffectiveLicense{}
	}
	if callerRole == RoleSuperAdmin {
		return stripCrossServiceCapabilities(EffectiveLicense{
			ActiveServices:   cloneStrings(tenant.ActiveServices),
			ActiveModules:    cloneStrings(tenant.ActiveModules),
			ActiveSubmodules: cloneStrings(tenant.ActiveSubmodules),
			ActiveFeatures:   cloneStrings(tenant.ActiveFeatures),
		})
	}
	if user == nil {
		return EffectiveLicense{}
	}
	if user.IsCompanyAdmin || hasWildcard(user.AllowedServices) {
		return stripCrossServiceCapabilities(EffectiveLicense{
			ActiveServices:   cloneStrings(tenant.ActiveServices),
			ActiveModules:    cloneStrings(tenant.ActiveModules),
			ActiveSubmodules: cloneStrings(tenant.ActiveSubmodules),
			ActiveFeatures:   cloneStrings(tenant.ActiveFeatures),
		})
	}

	tenantSvcSet := toSet(tenant.ActiveServices)
	userSvcSet := toSet(user.AllowedServices)

	effSvcs := make([]string, 0, len(tenant.ActiveServices))
	effSvcSet := make(map[string]bool)
	for _, sk := range tenant.ActiveServices {
		if userSvcSet[sk] || (sk == "ms-impresiones" && len(user.AllowedServices) > 0) {
			effSvcs = append(effSvcs, sk)
			effSvcSet[sk] = true
		}
	}

	modOwner := make(map[string]string)
	subOwner := make(map[string]licensegate.SubmoduleManifest)
	subSvc := make(map[string]string)
	featOwner := make(map[string]licensegate.FeatureManifest)
	featSvc := make(map[string]string)

	for _, svc := range cat {
		if !tenantSvcSet[svc.ServiceKey] {
			continue
		}
		for _, m := range svc.Modules {
			modOwner[m.ModuleKey] = svc.ServiceKey
		}
		for _, sm := range svc.Submodules {
			subOwner[sm.SubmoduleKey] = sm
			subSvc[sm.SubmoduleKey] = svc.ServiceKey
		}
		for _, f := range svc.Features {
			featOwner[f.FeatureKey] = f
			featSvc[f.FeatureKey] = svc.ServiceKey
		}
	}

	wildcardMods := hasWildcard(user.AllowedModules)
	noModRestriction := len(user.AllowedModules) == 0
	userModSet := toSet(user.AllowedModules)

	effMods := make([]string, 0, len(tenant.ActiveModules))
	effModSet := make(map[string]bool)
	for _, mk := range tenant.ActiveModules {
		if mk == "facturas_taller" && !effSvcSet["ms-taller"] {
			continue
		}
		ownerSvc := modOwner[mk]
		if !effSvcSet[ownerSvc] {
			continue
		}
		if wildcardMods || noModRestriction || userModSet[mk] || ownerSvc == "ms-impresiones" {
			effMods = append(effMods, mk)
			effModSet[mk] = true
		}
	}

	if !wildcardMods && !noModRestriction {
		svcHasAnyMod := make(map[string]bool)
		for _, mk := range effMods {
			svcHasAnyMod[modOwner[mk]] = true
		}
		hasUnknownMod := false
		for um := range userModSet {
			if _, known := modOwner[um]; !known {
				hasUnknownMod = true
				break
			}
		}
		if !hasUnknownMod {
			for _, mk := range tenant.ActiveModules {
				ownerSvc := modOwner[mk]
				if effSvcSet[ownerSvc] && !svcHasAnyMod[ownerSvc] {
					specifiedAnyForSvc := false
					for um := range userModSet {
						if modOwner[um] == ownerSvc {
							specifiedAnyForSvc = true
							break
						}
					}
					if !specifiedAnyForSvc {
						effMods = append(effMods, mk)
						effModSet[mk] = true
					}
				}
			}
		}
	}

	effSubs := make([]string, 0, len(tenant.ActiveSubmodules))
	effSubSet := make(map[string]bool)
	for _, sk := range tenant.ActiveSubmodules {
		sm, ok := subOwner[sk]
		if !ok || !effSvcSet[subSvc[sk]] {
			continue
		}
		if sm.DependsOnModule != "" && !effModSet[sm.DependsOnModule] {
			continue
		}
		effSubs = append(effSubs, sk)
		effSubSet[sk] = true
	}

	effFeats := make([]string, 0, len(tenant.ActiveFeatures))
	for _, fk := range tenant.ActiveFeatures {
		fm, ok := featOwner[fk]
		if !ok || !effSvcSet[featSvc[fk]] {
			continue
		}
		if fm.DependsOnModule != "" && !effModSet[fm.DependsOnModule] {
			continue
		}
		if fm.DependsOnSubmodule != "" && !effSubSet[fm.DependsOnSubmodule] {
			continue
		}
		effFeats = append(effFeats, fk)
	}

	return stripCrossServiceCapabilities(EffectiveLicense{
		ActiveServices:   effSvcs,
		ActiveModules:    effMods,
		ActiveSubmodules: effSubs,
		ActiveFeatures:   effFeats,
	})
}

func hasWildcard(items []string) bool {
	for _, it := range items {
		if strings.TrimSpace(it) == "*" {
			return true
		}
	}
	return false
}

func toSet(items []string) map[string]bool {
	out := make(map[string]bool, len(items))
	for _, it := range items {
		v := strings.TrimSpace(it)
		if v != "" {
			out[v] = true
		}
	}
	return out
}
