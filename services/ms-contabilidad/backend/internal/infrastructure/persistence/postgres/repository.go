package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"ms-contabilidad/internal/domain"
	"ms-contabilidad/internal/platform/authguard"
	"ms-contabilidad/internal/platform/dbpool"
	"ms-contabilidad/internal/platform/sequences"
	"ms-contabilidad/migrations"
	"strings"
	"sync"
	"time"
)

const (
	seedMarkerPrefix = "__SEEDED__"
	currentSeedVer   = 2
	demoTenantDB     = "db_demo_empresa"
)

func isDemoTenant(dbName string) bool {
	return (strings.TrimSpace(dbName) == demoTenantDB || strings.TrimSpace(dbName) == "demo-empresa" || strings.TrimSpace(dbName) == "tenant-demo")
}

func seqStartFor(dbName string, demoBase int) int {
	if isDemoTenant(dbName) {
		return demoBase
	}
	return 0
}

type Repository struct {
	dbMgr  *dbpool.Manager
	mu     sync.RWMutex
	seeded map[string]bool
}

func NewRepository(dbMgr *dbpool.Manager) *Repository {
	return &Repository{
		dbMgr:  dbMgr,
		seeded: make(map[string]bool),
	}
}

func (r *Repository) pool(ctx context.Context, dbName string) (*pgxpool.Pool, error) {
	p, err := r.dbMgr.OpenServicePoolFS(ctx, authguard.ResolveDBName(ctx, dbName), "ms-contabilidad", migrations.FS)
	if err != nil {
		return nil, err
	}
	if err := r.ensureSeeded(ctx, p, dbName); err != nil {
		return nil, err
	}
	return p, nil
}

func (r *Repository) ensureSeeded(ctx context.Context, p *pgxpool.Pool, dbName string) error {
	r.mu.RLock()
	done := r.seeded[dbName]
	r.mu.RUnlock()
	if done {
		return nil
	}

	tx, err := p.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(hashtext($1))`, dbName+"::ms-contabilidad::seed"); err != nil {
		return err
	}

	var marker int
	err = tx.QueryRow(ctx, `SELECT current_val FROM accounting.seq_counters WHERE prefix = $1`, seedMarkerPrefix).Scan(&marker)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return err
	}
	if marker >= currentSeedVer {
		if err := tx.Commit(ctx); err != nil {
			return err
		}
		r.mu.Lock()
		r.seeded[dbName] = true
		r.mu.Unlock()
		return nil
	}

	now := time.Now().UTC().Format("2006-01-02 15:04")
	periodYM := now[:7]
	catalog := domain.DefaultPucCatalog(now)

	for _, acc := range catalog {
		if _, err := tx.Exec(ctx, `
			INSERT INTO accounting.puc_accounts (id, code, name, category, created_at)
			VALUES ($1, $2, $3, $4, $5)
			ON CONFLICT (code) DO NOTHING
		`, acc.ID, acc.Code, acc.Name, acc.Category, acc.CreatedAt); err != nil {
			return err
		}
	}

	if isDemoTenant(dbName) {
		resolveAcc := func(ref string) *domain.PucAccount {
			for _, a := range catalog {
				if a.ID == ref || a.Code == ref {
					return a
				}
			}
			return nil
		}

		if marker == 0 {
			cmp1, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.VoucherSeqPrefix, seqStartFor(dbName, domain.VoucherSeqStart))
			if err != nil {
				return err
			}
			v1, err := domain.BuildAccountingVoucher(cmp1, resolveAcc, domain.CreateVoucherInput{
				VoucherType:    "CI",
				CostCenter:     "Comercial",
				PeriodYM:       periodYM,
				ThirdPartyID:   "cli-demo-1",
				ThirdPartyName: "Inversiones del Norte S.A.S.",
				ThirdPartyNit:  "900312880",
				Concept:        "Factura de venta con IVA 19% y anticipo Retefuente 2.5%",
				Lines: []domain.VoucherLineInput{
					{AccountID: "111005", Debit: 2155250, Credit: 0, Description: "Recaudo bancario neto factura corporativa"},
					{AccountID: "135515", Debit: 46250, Credit: 0, Description: "Anticipo Retefuente 2.5% practicada por cliente"},
					{AccountID: "413505", Debit: 0, Credit: 1850000, Description: "Ingreso operacional venta mercancías"},
					{AccountID: "240805", Debit: 0, Credit: 351500, Description: "IVA generado tarifa general 19%"},
				},
			}, "contador@empresa.co", now)
			if err == nil && v1 != nil {
				if err := insertVoucherTx(ctx, tx, v1); err != nil {
					return err
				}
			}
		}

		var hasRetentions bool
		if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM accounting.tax_retentions)`).Scan(&hasRetentions); err != nil {
			return err
		}
		if !hasRetentions {
			cmp2, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.VoucherSeqPrefix, seqStartFor(dbName, domain.VoucherSeqStart))
			if err != nil {
				return err
			}
			v2, err := domain.BuildAccountingVoucher(cmp2, resolveAcc, domain.CreateVoucherInput{
				VoucherType:    "CC",
				CostCenter:     "Administración",
				PeriodYM:       periodYM,
				ThirdPartyName: "Consultores Tributarios Asociados S.A.S.",
				ThirdPartyNit:  "800197268",
				Concept:        "Causación honorarios revisoría fiscal con IVA y retenciones",
				Lines: []domain.VoucherLineInput{
					{AccountID: "511025", Debit: 1200000, Credit: 0, Description: "Honorarios asesoría contable y tributaria"},
					{AccountID: "240810", Debit: 228000, Credit: 0, Description: "IVA descontable servicios profesionales 19%"},
					{AccountID: "236515", Debit: 0, Credit: 132000, Description: "Retención en la fuente honorarios 11%"},
					{AccountID: "236805", Debit: 0, Credit: 11592, Description: "ReteICA servicios profesionales 9.66x1000"},
					{AccountID: "233525", Debit: 0, Credit: 1284408, Description: "Cuenta por pagar neta firma consultora"},
				},
			}, "contador@empresa.co", now)
			if err == nil && v2 != nil {
				_ = insertVoucherTx(ctx, tx, v2)
			}

			retCode, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.RetentionSeqPrefix, seqStartFor(dbName, domain.RetentionSeqStart))
			if err == nil {
				ret1, rErr := domain.NewTaxRetention(retCode, domain.CreateRetentionInput{
					TaxKind:        "RETEFUENTE",
					ConceptCode:    "5002",
					ConceptName:    "Honorarios y Consultoría Persona Jurídica (11%)",
					ThirdPartyName: "Consultores Tributarios Asociados S.A.S.",
					ThirdPartyNit:  "800197268",
					DaneCode:       "11001",
					PeriodYM:       periodYM,
					BaseAmount:     1200000,
					RatePct:        11,
				}, "contador@empresa.co", now)
				if rErr == nil && ret1 != nil {
					if v2 != nil {
						ret1.VoucherCode = v2.Code
					}
					_, _ = tx.Exec(ctx, `
						INSERT INTO accounting.tax_retentions (
							id, code, tax_kind, concept_code, concept_name,
							third_party_name, third_party_nit, nit_dv, dane_code, municipality,
							period_ym, base_amount, rate_pct, retained_amount, voucher_code, created_by, created_at
						) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
						ON CONFLICT DO NOTHING
					`,
						ret1.ID, ret1.Code, ret1.TaxKind, ret1.ConceptCode, ret1.ConceptName,
						ret1.ThirdPartyName, ret1.ThirdPartyNit, ret1.NitDV, ret1.DaneCode, ret1.Municipality,
						ret1.PeriodYM, ret1.BaseAmount, ret1.RatePct, ret1.RetainedAmount, ret1.VoucherCode,
						ret1.CreatedBy, ret1.CreatedAt,
					)
				}
			}

			pptCode, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.PaperSeqPrefix, seqStartFor(dbName, domain.PaperSeqStart))
			if err == nil {
				wp1, wErr := domain.NewWorkingPaper(pptCode, domain.CreateWorkingPaperInput{
					PaperType:    "RST",
					Title:        "Estudio Comparativo Anual Ordinario vs Régimen Simple (Ley 2277)",
					PeriodYM:     periodYM,
					SummaryValue: 18450000,
					Verdict:      "RÉGIMEN SIMPLE (RST) — Ahorro proyectado positivo",
					Payload: map[string]any{
						"activityGroup":        "GRUPO_2",
						"annualGrossIncome":    420000000,
						"annualCostsExpenses":  260000000,
						"recommendedRegime":    "RÉGIMEN SIMPLE (RST)",
						"annualSavingsWithRst": 18450000,
					},
				}, "contador@empresa.co", now)
				if wErr == nil && wp1 != nil {
					pRaw, _ := json.Marshal(wp1.Payload)
					_, _ = tx.Exec(ctx, `
						INSERT INTO accounting.working_papers (
							id, code, paper_type, title, period_ym, third_party_nit,
							summary_value, verdict, payload_json, created_by, created_at
						) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11)
						ON CONFLICT DO NOTHING
					`,
						wp1.ID, wp1.Code, wp1.PaperType, wp1.Title, wp1.PeriodYM, wp1.ThirdPartyNit,
						wp1.SummaryValue, wp1.Verdict, string(pRaw), wp1.CreatedBy, wp1.CreatedAt,
					)
				}
			}
		}
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO accounting.seq_counters (prefix, current_val) VALUES ($1, $2)
		ON CONFLICT (prefix) DO UPDATE SET current_val = EXCLUDED.current_val
	`, seedMarkerPrefix, currentSeedVer); err != nil {
		return err
	}

	if err := tx.Commit(ctx); err != nil {
		return err
	}
	r.mu.Lock()
	r.seeded[dbName] = true
	r.mu.Unlock()
	return nil
}

func insertVoucherTx(ctx context.Context, tx pgx.Tx, voucher *domain.AccountingVoucher) error {
	linesRaw, err := json.Marshal(voucher.Lines)
	if err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `
		INSERT INTO accounting.vouchers (
			id, code, voucher_type, cost_center, period_ym, status, created_by,
			debit_account_id, debit_account_code, debit_account_name,
			credit_account_id, credit_account_code, credit_account_name,
			third_party_id, third_party_name, third_party_nit, concept, amount, lines_json, created_at
		) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19::jsonb,$20)
		ON CONFLICT (code) DO NOTHING
	`,
		voucher.ID, voucher.Code, voucher.VoucherType, voucher.CostCenter, voucher.PeriodYM, voucher.Status, voucher.CreatedBy,
		voucher.DebitAccountID, voucher.DebitAccountCode, voucher.DebitAccountName,
		voucher.CreditAccountID, voucher.CreditAccountCode, voucher.CreditAccountName,
		voucher.ThirdPartyID, voucher.ThirdPartyName, voucher.ThirdPartyNit,
		voucher.Concept, voucher.Amount, string(linesRaw), voucher.CreatedAt,
	)
	return err
}

func loadAllAccountsTx(ctx context.Context, q interface {
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
}) ([]*domain.PucAccount, error) {
	rows, err := q.Query(ctx, `
		SELECT id, code, name, category, created_at
		FROM accounting.puc_accounts
		ORDER BY code ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	accounts := []*domain.PucAccount{}
	for rows.Next() {
		var item domain.PucAccount
		if err := rows.Scan(&item.ID, &item.Code, &item.Name, &item.Category, &item.CreatedAt); err != nil {
			return nil, err
		}
		accounts = append(accounts, &item)
	}
	return accounts, rows.Err()
}
