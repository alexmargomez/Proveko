package application

import (
	"context"
	"fmt"
	"strings"

	"ms-impresiones/internal/domain"
	"ms-impresiones/internal/platform/apperr"
)

type PrintUseCase struct {
	repo domain.BrandingRepository
}

func NewPrintUseCase(repo domain.BrandingRepository) *PrintUseCase {
	return &PrintUseCase{repo: repo}
}

func (uc *PrintUseCase) GetBranding(ctx context.Context) (domain.BrandingConfig, error) {
	if err := domain.CheckModule(ctx, "config_membretes"); err != nil {
		return domain.BrandingConfig{}, err
	}
	tc := domain.ScopeFromContext(ctx)
	if strings.TrimSpace(tc.TenantID) == "" {
		return domain.BrandingConfig{}, apperr.Unauthorized("Contexto de empresa no disponible")
	}
	cfg, err := uc.repo.GetBranding(ctx, tc.TenantID)
	if err != nil {
		return domain.BrandingConfig{}, err
	}
	return domain.NormalizeBranding(cfg, false)
}

func (uc *PrintUseCase) UpdateBranding(ctx context.Context, input domain.BrandingConfig) (domain.BrandingConfig, error) {
	if err := domain.CheckModule(ctx, "config_membretes"); err != nil {
		return domain.BrandingConfig{}, err
	}
	tc := domain.ScopeFromContext(ctx)
	if strings.TrimSpace(tc.TenantID) == "" {
		return domain.BrandingConfig{}, apperr.Unauthorized("Contexto de empresa no disponible")
	}
	normalized, err := domain.NormalizeBranding(input, true)
	if err != nil {
		return domain.BrandingConfig{}, err
	}
	return uc.repo.SaveBranding(ctx, tc.TenantID, tc.IdempotencyKey, normalized)
}

func (uc *PrintUseCase) RenderDocument(ctx context.Context, raw domain.RenderRequest) (domain.RenderOutput, error) {
	tc := domain.ScopeFromContext(ctx)
	if strings.TrimSpace(tc.TenantID) == "" {
		return domain.RenderOutput{}, apperr.Unauthorized("Contexto de empresa no disponible")
	}
	req, err := domain.NormalizeRenderRequest(raw)
	if err != nil {
		return domain.RenderOutput{}, err
	}
	if req.Actor == "" {
		req.Actor = tc.Actor
	}

	branding, err := uc.repo.GetBranding(ctx, tc.TenantID)
	if err != nil {
		return domain.RenderOutput{}, err
	}
	branding, _ = domain.NormalizeBranding(branding, false)
	branding = domain.WithRenderFallbacks(branding)

	variantKey := domain.ResolveLayoutVariant(req.LayoutVariant, branding.DefaultFormat)
	req.LayoutVariant = variantKey

	if logErr := uc.repo.RecordRenderLog(ctx, tc.TenantID, req, variantKey); logErr != nil {
		return domain.RenderOutput{}, logErr
	}

	title := fmt.Sprintf("%s %s — %s", req.DocumentType, req.DocumentNumber, branding.CompanyName)
	return domain.RenderOutput{
		Title:    title,
		Format:   variantKey,
		Branding: branding,
		Document: req,
	}, nil
}
