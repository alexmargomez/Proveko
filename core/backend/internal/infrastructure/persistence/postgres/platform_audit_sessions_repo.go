package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"ms-core/internal/domain"
	"ms-core/internal/platform/apperr"
	"time"
)

func (r *TenantRepository) BumpPlatformUserSessionVersion(ctx context.Context, userID string) (int, error) {
	p, err := r.pool(ctx)
	if err != nil {
		return 0, err
	}
	var next int
	err = p.QueryRow(ctx, `
		UPDATE core_control.platform_users
		SET session_version = COALESCE(session_version, 1) + 1, updated_at = $1
		WHERE user_id = $2
		RETURNING session_version
	`, time.Now().UTC().Format(time.RFC3339), userID).Scan(&next)
	if errors.Is(err, pgx.ErrNoRows) {
		return 0, apperr.NotFound("Operador de plataforma no encontrado")
	}
	return next, err
}

func (r *TenantRepository) TouchPlatformUserLogin(ctx context.Context, userID, timestamp string) error {
	p, err := r.pool(ctx)
	if err != nil {
		return err
	}
	_, err = p.Exec(ctx, `UPDATE core_control.platform_users SET last_login_at = $1 WHERE user_id = $2`, timestamp, userID)
	return err
}

func (r *TenantRepository) GetCatalogOverrides(ctx context.Context) (domain.CatalogOverrideConfig, error) {
	p, err := r.pool(ctx)
	if err != nil {
		return domain.DefaultCatalogOverrideConfig(), err
	}
	var raw []byte
	err = p.QueryRow(ctx, `SELECT payload::text FROM core_control.catalog_overrides WHERE override_key = 'global'`).Scan(&raw)
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.DefaultCatalogOverrideConfig(), nil
	}
	if err != nil {
		return domain.DefaultCatalogOverrideConfig(), err
	}
	out := domain.DefaultCatalogOverrideConfig()
	if len(raw) > 0 {
		if err := json.Unmarshal(raw, &out); err != nil {
			return domain.DefaultCatalogOverrideConfig(), err
		}
	}
	if out.Services == nil {
		out.Services = make(map[string]domain.ServiceCommercialOverride)
	}
	if out.Presets == nil {
		out.Presets = make(map[string]domain.PresetCommercialOverride)
	}
	return out, nil
}

func (r *TenantRepository) SaveCatalogOverrides(ctx context.Context, cfg domain.CatalogOverrideConfig) error {
	p, err := r.pool(ctx)
	if err != nil {
		return err
	}
	if cfg.Services == nil {
		cfg.Services = make(map[string]domain.ServiceCommercialOverride)
	}
	if cfg.Presets == nil {
		cfg.Presets = make(map[string]domain.PresetCommercialOverride)
	}
	raw, err := json.Marshal(cfg)
	if err != nil {
		return err
	}
	_, err = p.Exec(ctx, `
		INSERT INTO core_control.catalog_overrides (override_key, payload, updated_at)
		VALUES ('global', $1::jsonb, $2)
		ON CONFLICT (override_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = EXCLUDED.updated_at
	`, string(raw), time.Now().UTC().Format(time.RFC3339))
	return err
}

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}
