package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"ms-contabilidad/internal/domain"
	"ms-contabilidad/internal/platform/apperr"
	"ms-contabilidad/internal/platform/money"
	"ms-contabilidad/internal/platform/sequences"
	"strings"
	"time"
)

func (r *Repository) CreateRetention(ctx context.Context, dbName, idemKey, createdBy string, in domain.CreateRetentionInput) (*domain.TaxRetention, error) {
	p, err := r.pool(ctx, dbName)
	if err != nil {
		return nil, err
	}
	tx, err := p.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if idemKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `
			SELECT response_json::text FROM accounting.idempotency_keys
			WHERE scope = 'retention' AND idem_key = $1
		`, idemKey).Scan(&raw)
		if err == nil {
			var cached domain.TaxRetention
			if json.Unmarshal(raw, &cached) == nil {
				return &cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return nil, err
		}
	}

	now := time.Now().UTC().Format("2006-01-02 15:04")
	if _, err := domain.NewTaxRetention("TMP", in, createdBy, now); err != nil {
		return nil, err
	}
	code, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.RetentionSeqPrefix, seqStartFor(dbName, domain.RetentionSeqStart))
	if err != nil {
		return nil, err
	}
	ret, err := domain.NewTaxRetention(code, in, createdBy, now)
	if err != nil {
		return nil, err
	}

	if in.AutoPostPuc {
		var isClosed bool
		_ = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM accounting.closed_periods WHERE period_ym = $1)`, ret.PeriodYM).Scan(&isClosed)
		if !isClosed {
			accounts, aErr := loadAllAccountsTx(ctx, tx)
			if aErr == nil {
				expenseCode := "511025"
				taxCode := "236515"
				if ret.ConceptCode == "5007" {
					expenseCode = "143505"
					taxCode = "236540"
				} else if ret.ConceptCode == "5004" {
					expenseCode = "513530"
					taxCode = "236525"
				} else if ret.ConceptCode == "5005" {
					expenseCode = "512010"
					taxCode = "236540"
				}
				if strings.EqualFold(ret.TaxKind, "RETEICA") {
					taxCode = "236805"
				}
				netPayable := money.RoundCents(ret.BaseAmount - ret.RetainedAmount)
				resolveAcc := func(ref string) *domain.PucAccount {
					for _, a := range accounts {
						if a.ID == ref || a.Code == ref {
							return a
						}
					}
					return nil
				}
				vCode, vSeqErr := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.VoucherSeqPrefix, seqStartFor(dbName, domain.VoucherSeqStart))
				if vSeqErr == nil {
					v, vErr := domain.BuildAccountingVoucher(vCode, resolveAcc, domain.CreateVoucherInput{
						VoucherType:    "CC",
						PeriodYM:       ret.PeriodYM,
						ThirdPartyName: ret.ThirdPartyName,
						ThirdPartyNit:  ret.ThirdPartyNit,
						Concept:        "Causación automática " + ret.ConceptName + " (" + ret.Code + ")",
						Lines: []domain.VoucherLineInput{
							{AccountID: expenseCode, Debit: ret.BaseAmount, Credit: 0, Description: ret.ConceptName},
							{AccountID: taxCode, Debit: 0, Credit: ret.RetainedAmount, Description: ret.TaxKind + " practicada"},
							{AccountID: "220505", Debit: 0, Credit: netPayable, Description: "Saldo neto por pagar a tercero"},
						},
					}, createdBy, now)
					if vErr == nil && v != nil {
						if insertVoucherTx(ctx, tx, v) == nil {
							ret.VoucherCode = v.Code
						}
					}
				}
			}
		}
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO accounting.tax_retentions (
			id, code, tax_kind, concept_code, concept_name,
			third_party_name, third_party_nit, nit_dv, dane_code, municipality,
			period_ym, base_amount, rate_pct, retained_amount, voucher_code, created_by, created_at
		) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
	`,
		ret.ID, ret.Code, ret.TaxKind, ret.ConceptCode, ret.ConceptName,
		ret.ThirdPartyName, ret.ThirdPartyNit, ret.NitDV, ret.DaneCode, ret.Municipality,
		ret.PeriodYM, ret.BaseAmount, ret.RatePct, ret.RetainedAmount, ret.VoucherCode,
		ret.CreatedBy, ret.CreatedAt,
	); err != nil {
		return nil, err
	}

	if idemKey != "" {
		raw, _ := json.Marshal(ret)
		_, _ = tx.Exec(ctx, `
			INSERT INTO accounting.idempotency_keys (scope, idem_key, response_json)
			VALUES ('retention', $1, $2::jsonb)
		`, idemKey, string(raw))
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}
	return ret, nil
}

func (r *Repository) CreateWorkingPaper(ctx context.Context, dbName, idemKey, createdBy string, in domain.CreateWorkingPaperInput) (*domain.WorkingPaper, error) {
	p, err := r.pool(ctx, dbName)
	if err != nil {
		return nil, err
	}
	tx, err := p.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if idemKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `
			SELECT response_json::text FROM accounting.idempotency_keys
			WHERE scope = 'paper' AND idem_key = $1
		`, idemKey).Scan(&raw)
		if err == nil {
			var cached domain.WorkingPaper
			if json.Unmarshal(raw, &cached) == nil {
				return &cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return nil, err
		}
	}

	now := time.Now().UTC().Format("2006-01-02 15:04")
	if _, err := domain.NewWorkingPaper("TMP", in, createdBy, now); err != nil {
		return nil, err
	}
	code, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.PaperSeqPrefix, seqStartFor(dbName, domain.PaperSeqStart))
	if err != nil {
		return nil, err
	}
	wp, err := domain.NewWorkingPaper(code, in, createdBy, now)
	if err != nil {
		return nil, err
	}
	pRaw, err := json.Marshal(wp.Payload)
	if err != nil {
		return nil, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO accounting.working_papers (
			id, code, paper_type, title, period_ym, third_party_nit,
			summary_value, verdict, payload_json, created_by, created_at
		) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11)
	`,
		wp.ID, wp.Code, wp.PaperType, wp.Title, wp.PeriodYM, wp.ThirdPartyNit,
		wp.SummaryValue, wp.Verdict, string(pRaw), wp.CreatedBy, wp.CreatedAt,
	); err != nil {
		return nil, err
	}

	if idemKey != "" {
		raw, _ := json.Marshal(wp)
		_, _ = tx.Exec(ctx, `
			INSERT INTO accounting.idempotency_keys (scope, idem_key, response_json)
			VALUES ('paper', $1, $2::jsonb)
		`, idemKey, string(raw))
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}
	return wp, nil
}

func (r *Repository) ClosePeriod(ctx context.Context, dbName, closedBy string, in domain.ClosePeriodInput) (*domain.ClosedPeriod, error) {
	p, err := r.pool(ctx, dbName)
	if err != nil {
		return nil, err
	}
	periodYM, err := domain.ValidatePeriodYM(in.PeriodYM, "")
	if err != nil || strings.TrimSpace(in.PeriodYM) == "" {
		return nil, apperr.Validation("Debes indicar un periodo válido en formato AAAA-MM para ejecutar el cierre")
	}
	now := time.Now().UTC().Format("2006-01-02 15:04")
	author := strings.TrimSpace(closedBy)
	if author == "" {
		author = "contador"
	}
	notes := strings.TrimSpace(in.Notes)
	if notes == "" {
		notes = "Cierre contable mensual bloqueado para auditoría"
	}
	cp := &domain.ClosedPeriod{
		PeriodYM: periodYM,
		Notes:    notes,
		ClosedBy: author,
		ClosedAt: now,
	}
	if _, err := p.Exec(ctx, `
		INSERT INTO accounting.closed_periods (period_ym, notes, closed_by, closed_at)
		VALUES ($1, $2, $3, $4)
		ON CONFLICT (period_ym) DO UPDATE SET notes = EXCLUDED.notes, closed_by = EXCLUDED.closed_by, closed_at = EXCLUDED.closed_at
	`, cp.PeriodYM, cp.Notes, cp.ClosedBy, cp.ClosedAt); err != nil {
		return nil, err
	}
	return cp, nil
}

func (r *Repository) ReopenPeriod(ctx context.Context, dbName, periodYM string) error {
	p, err := r.pool(ctx, dbName)
	if err != nil {
		return err
	}
	tag, err := p.Exec(ctx, `DELETE FROM accounting.closed_periods WHERE period_ym = $1`, strings.TrimSpace(periodYM))
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return apperr.NotFound("El periodo indicado no se encuentra cerrado")
	}
	return nil
}

func isUniqueViolation(err error) bool {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return true
	}
	return strings.Contains(strings.ToLower(err.Error()), "duplicate key")
}
