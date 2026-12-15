package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"strings"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
	"ms-contabilidad/internal/domain"
	"ms-contabilidad/internal/platform/apperr"
	"ms-contabilidad/internal/platform/dbpool"
	"ms-contabilidad/internal/platform/money"
	"ms-contabilidad/internal/platform/sequences"
	"ms-contabilidad/migrations"
)

const (
	seedMarkerPrefix  = "__SEEDED__"
	currentSeedVer    = 2
	demoTenantDB      = "db_demo_empresa"
)

func isDemoTenant(dbName string) bool {
	return strings.TrimSpace(dbName) == demoTenantDB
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
	p, err := r.dbMgr.OpenServicePool(ctx, dbName, "ms-contabilidad", migrations.SchemaSQL)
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

func (r *Repository) GetAll(ctx context.Context, dbName string) (*domain.AllState, error) {
	p, err := r.pool(ctx, dbName)
	if err != nil {
		return nil, err
	}

	nextVoucher, err := sequences.PeekSQL(ctx, p, domain.SchemaName, domain.VoucherSeqPrefix, seqStartFor(dbName, domain.VoucherSeqStart))
	if err != nil {
		return nil, err
	}
	nextRetention, err := sequences.PeekSQL(ctx, p, domain.SchemaName, domain.RetentionSeqPrefix, seqStartFor(dbName, domain.RetentionSeqStart))
	if err != nil {
		return nil, err
	}
	nextPaper, err := sequences.PeekSQL(ctx, p, domain.SchemaName, domain.PaperSeqPrefix, seqStartFor(dbName, domain.PaperSeqStart))
	if err != nil {
		return nil, err
	}

	accounts, err := loadAllAccountsTx(ctx, p)
	if err != nil {
		return nil, err
	}

	vRows, err := p.Query(ctx, `
		SELECT id, code, voucher_type, cost_center, period_ym, status, created_by,
		       debit_account_id, debit_account_code, debit_account_name,
		       credit_account_id, credit_account_code, credit_account_name,
		       third_party_id, third_party_name, third_party_nit, concept, amount::float8, lines_json::text, created_at
		FROM accounting.vouchers
		ORDER BY created_at DESC, code DESC
	`)
	if err != nil {
		return nil, err
	}
	defer vRows.Close()

	vouchers := []*domain.AccountingVoucher{}
	for vRows.Next() {
		var (
			item     domain.AccountingVoucher
			linesRaw string
		)
		if err := vRows.Scan(
			&item.ID, &item.Code, &item.VoucherType, &item.CostCenter, &item.PeriodYM, &item.Status, &item.CreatedBy,
			&item.DebitAccountID, &item.DebitAccountCode, &item.DebitAccountName,
			&item.CreditAccountID, &item.CreditAccountCode, &item.CreditAccountName,
			&item.ThirdPartyID, &item.ThirdPartyName, &item.ThirdPartyNit,
			&item.Concept, &item.Amount, &linesRaw, &item.CreatedAt,
		); err != nil {
			return nil, err
		}
		if strings.TrimSpace(linesRaw) != "" {
			_ = json.Unmarshal([]byte(linesRaw), &item.Lines)
		}
		if len(item.Lines) < 2 {
			item.Lines = item.EffectiveLines()
		}
		if item.PeriodYM == "" && len(item.CreatedAt) >= 7 {
			item.PeriodYM = item.CreatedAt[:7]
		}
		vouchers = append(vouchers, &item)
	}
	if err := vRows.Err(); err != nil {
		return nil, err
	}

	retRows, err := p.Query(ctx, `
		SELECT id, code, tax_kind, concept_code, concept_name,
		       third_party_name, third_party_nit, nit_dv, dane_code, municipality,
		       period_ym, base_amount::float8, rate_pct::float8, retained_amount::float8,
		       voucher_code, created_by, created_at
		FROM accounting.tax_retentions
		ORDER BY created_at DESC, code DESC
	`)
	if err != nil {
		return nil, err
	}
	defer retRows.Close()

	retentions := []*domain.TaxRetention{}
	for retRows.Next() {
		var ret domain.TaxRetention
		if err := retRows.Scan(
			&ret.ID, &ret.Code, &ret.TaxKind, &ret.ConceptCode, &ret.ConceptName,
			&ret.ThirdPartyName, &ret.ThirdPartyNit, &ret.NitDV, &ret.DaneCode, &ret.Municipality,
			&ret.PeriodYM, &ret.BaseAmount, &ret.RatePct, &ret.RetainedAmount,
			&ret.VoucherCode, &ret.CreatedBy, &ret.CreatedAt,
		); err != nil {
			return nil, err
		}
		retentions = append(retentions, &ret)
	}
	if err := retRows.Err(); err != nil {
		return nil, err
	}

	wpRows, err := p.Query(ctx, `
		SELECT id, code, paper_type, title, period_ym, third_party_nit,
		       summary_value::float8, verdict, payload_json::text, created_by, created_at
		FROM accounting.working_papers
		ORDER BY created_at DESC, code DESC
	`)
	if err != nil {
		return nil, err
	}
	defer wpRows.Close()

	papers := []*domain.WorkingPaper{}
	for wpRows.Next() {
		var (
			wp         domain.WorkingPaper
			payloadRaw string
		)
		if err := wpRows.Scan(
			&wp.ID, &wp.Code, &wp.PaperType, &wp.Title, &wp.PeriodYM, &wp.ThirdPartyNit,
			&wp.SummaryValue, &wp.Verdict, &payloadRaw, &wp.CreatedBy, &wp.CreatedAt,
		); err != nil {
			return nil, err
		}
		wp.Payload = map[string]any{}
		if strings.TrimSpace(payloadRaw) != "" {
			_ = json.Unmarshal([]byte(payloadRaw), &wp.Payload)
		}
		papers = append(papers, &wp)
	}
	if err := wpRows.Err(); err != nil {
		return nil, err
	}

	cpRows, err := p.Query(ctx, `
		SELECT period_ym, notes, closed_by, closed_at
		FROM accounting.closed_periods
		ORDER BY period_ym DESC
	`)
	if err != nil {
		return nil, err
	}
	defer cpRows.Close()

	closedPeriods := []*domain.ClosedPeriod{}
	for cpRows.Next() {
		var cp domain.ClosedPeriod
		if err := cpRows.Scan(&cp.PeriodYM, &cp.Notes, &cp.ClosedBy, &cp.ClosedAt); err != nil {
			return nil, err
		}
		closedPeriods = append(closedPeriods, &cp)
	}
	if err := cpRows.Err(); err != nil {
		return nil, err
	}

	balances := domain.ComputeAccountBalances(accounts, vouchers)
	return &domain.AllState{
		NextCode:            nextVoucher,
		NextVoucherCode:     nextVoucher,
		NextRetentionCode:   nextRetention,
		NextPaperCode:       nextPaper,
		DefaultUvt:          domain.DefaultUvtCOP,
		DefaultSmmlv:        domain.DefaultSmmlvCOP,
		PucAccounts:         accounts,
		Vouchers:            vouchers,
		Balances:            balances,
		FinancialStatements: domain.ComputeFinancialStatements(balances),
		Retentions:          retentions,
		WorkingPapers:       papers,
		ClosedPeriods:       closedPeriods,
		ExogenaDraft:        domain.BuildExogenaDraft(vouchers, retentions),
		DaneMunicipalities:  domain.OfficialDaneMunicipalities(),
	}, nil
}

func (r *Repository) CreatePucAccount(ctx context.Context, dbName, idemKey string, in domain.CreatePucAccountInput) (*domain.PucAccount, error) {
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
			WHERE scope = 'puc' AND idem_key = $1
		`, idemKey).Scan(&raw)
		if err == nil {
			var cached domain.PucAccount
			if json.Unmarshal(raw, &cached) == nil {
				return &cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return nil, err
		}
	}

	now := time.Now().UTC().Format("2006-01-02 15:04")
	acc, err := domain.NewPucAccount(money.NewID("puc"), in, now)
	if err != nil {
		return nil, err
	}

	var exists bool
	if err := tx.QueryRow(ctx, `
		SELECT EXISTS(SELECT 1 FROM accounting.puc_accounts WHERE code = $1)
	`, acc.Code).Scan(&exists); err != nil {
		return nil, err
	}
	if exists {
		return nil, apperr.Conflict("La subcuenta PUC " + acc.Code + " ya se encuentra registrada en el catálogo")
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO accounting.puc_accounts (id, code, name, category, created_at)
		VALUES ($1, $2, $3, $4, $5)
	`, acc.ID, acc.Code, acc.Name, acc.Category, acc.CreatedAt); err != nil {
		if isUniqueViolation(err) {
			return nil, apperr.Conflict("La subcuenta PUC " + acc.Code + " ya se encuentra registrada en el catálogo")
		}
		return nil, err
	}

	if idemKey != "" {
		raw, err := json.Marshal(acc)
		if err != nil {
			return nil, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO accounting.idempotency_keys (scope, idem_key, response_json)
			VALUES ('puc', $1, $2::jsonb)
		`, idemKey, string(raw)); err != nil {
			return nil, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}
	return acc, nil
}

func (r *Repository) CreateVoucher(ctx context.Context, dbName, idemKey, createdBy string, in domain.CreateVoucherInput) (*domain.AccountingVoucher, error) {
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
			WHERE scope = 'voucher' AND idem_key = $1
		`, idemKey).Scan(&raw)
		if err == nil {
			var cached domain.AccountingVoucher
			if json.Unmarshal(raw, &cached) == nil {
				return &cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return nil, err
		}
	}

	now := time.Now().UTC().Format("2006-01-02 15:04")
	periodYM, err := domain.ValidatePeriodYM(in.PeriodYM, now)
	if err != nil {
		return nil, err
	}

	var isClosed bool
	if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM accounting.closed_periods WHERE period_ym = $1)`, periodYM).Scan(&isClosed); err != nil {
		return nil, err
	}
	if isClosed {
		return nil, apperr.Conflict("El periodo contable " + periodYM + " se encuentra cerrado y bloqueado para nuevos asientos")
	}

	accounts, err := loadAllAccountsTx(ctx, tx)
	if err != nil {
		return nil, err
	}
	resolveAcc := func(ref string) *domain.PucAccount {
		for _, a := range accounts {
			if a.ID == ref || a.Code == ref {
				return a
			}
		}
		return nil
	}

	if _, err := domain.BuildAccountingVoucher("TMP", resolveAcc, in, createdBy, now); err != nil {
		return nil, err
	}

	code, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.VoucherSeqPrefix, seqStartFor(dbName, domain.VoucherSeqStart))
	if err != nil {
		return nil, err
	}
	voucher, err := domain.BuildAccountingVoucher(code, resolveAcc, in, createdBy, now)
	if err != nil {
		return nil, err
	}

	if err := insertVoucherTx(ctx, tx, voucher); err != nil {
		return nil, err
	}

	if idemKey != "" {
		raw, err := json.Marshal(voucher)
		if err != nil {
			return nil, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO accounting.idempotency_keys (scope, idem_key, response_json)
			VALUES ('voucher', $1, $2::jsonb)
		`, idemKey, string(raw)); err != nil {
			return nil, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}
	return voucher, nil
}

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
