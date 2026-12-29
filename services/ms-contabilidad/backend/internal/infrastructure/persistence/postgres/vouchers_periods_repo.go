package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"ms-contabilidad/internal/domain"
	"ms-contabilidad/internal/platform/apperr"
	"ms-contabilidad/internal/platform/money"
	"ms-contabilidad/internal/platform/sequences"
	"strings"
	"time"
)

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
