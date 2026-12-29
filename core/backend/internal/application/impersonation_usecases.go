package application

import (
	"context"
	"ms-core/internal/domain"
	"ms-core/internal/platform/apperr"
	"ms-core/internal/platform/licensegate"
	"strings"
)

func (s *CoreService) applyCatalogOverrides(ctx context.Context, baseCat []licensegate.ServiceManifest, basePresets []domain.BusinessPresetSpec, basePricing domain.PricingMatrixCOP) ([]licensegate.ServiceManifest, []domain.BusinessPresetSpec, domain.PricingMatrixCOP) {
	if s.staffRepo == nil {
		return baseCat, basePresets, basePricing
	}
	ov, err := s.staffRepo.GetCatalogOverrides(ctx)
	if err != nil {
		return baseCat, basePresets, basePricing
	}
	pricing := basePricing
	if ov.Pricing != nil {
		if ov.Pricing.ExtraServiceCop > 0 {
			pricing.ExtraServiceCop = ov.Pricing.ExtraServiceCop
		}
		if ov.Pricing.ExtraModuleCop > 0 {
			pricing.ExtraModuleCop = ov.Pricing.ExtraModuleCop
		}
		if ov.Pricing.ExtraSubmoduleCop > 0 {
			pricing.ExtraSubmoduleCop = ov.Pricing.ExtraSubmoduleCop
		}
		if ov.Pricing.ExtraFeatureCop > 0 {
			pricing.ExtraFeatureCop = ov.Pricing.ExtraFeatureCop
		}
	}

	filteredCat := make([]licensegate.ServiceManifest, 0, len(baseCat))
	hiddenServices := make(map[string]bool)
	for _, svc := range baseCat {
		if so, has := ov.Services[svc.ServiceKey]; has {
			if !so.VisibleInStore || !so.PubliclySellable {
				hiddenServices[svc.ServiceKey] = true
				continue
			}
			if strings.TrimSpace(so.CustomDisplayName) != "" {
				svc.DisplayName = strings.TrimSpace(so.CustomDisplayName)
			}
		}
		filteredCat = append(filteredCat, svc)
	}

	filteredPresets := make([]domain.BusinessPresetSpec, 0, len(basePresets))
	for _, pr := range basePresets {
		if po, has := ov.Presets[pr.Key]; has {
			if !po.VisibleInStore {
				continue
			}
			if po.CustomMonthlyCop > 0 {
				pr.BaseMonthlyCop = po.CustomMonthlyCop
			}
		}
		if len(hiddenServices) > 0 {
			cleaned := make([]string, 0, len(pr.IncludedServices))
			for _, sk := range pr.IncludedServices {
				if !hiddenServices[sk] {
					cleaned = append(cleaned, sk)
				}
			}
			pr.IncludedServices = cleaned
		}
		filteredPresets = append(filteredPresets, pr)
	}

	return filteredCat, filteredPresets, pricing
}

func validatePlatformPermissions(raw []string) ([]string, error) {
	clean := dedupeStrings(raw)
	for _, p := range clean {
		if !domain.IsValidPlatformPermission(p) {
			return nil, apperr.Validation("Permiso de plataforma no reconocido: " + p)
		}
	}
	return clean, nil
}

func sanitizeRoleKey(raw string) string {
	var b strings.Builder
	for _, r := range strings.ToLower(strings.TrimSpace(raw)) {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') || r == '_' {
			b.WriteRune(r)
		} else if r == '-' || r == ' ' {
			b.WriteRune('_')
		}
	}
	return strings.Trim(b.String(), "_")
}
