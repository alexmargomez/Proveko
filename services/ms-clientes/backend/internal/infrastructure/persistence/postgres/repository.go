package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"ms-clientes/internal/domain"
	"ms-clientes/internal/platform/authguard"
	"ms-clientes/internal/platform/dbpool"
	"ms-clientes/internal/platform/sequences"
	"ms-clientes/migrations"
	"strings"
	"sync"
	"time"
)

const (
	schemaName = "customers"
	serviceKey = "ms-clientes"
)

type Repository struct {
	dbMgr  *dbpool.Manager
	seedMu sync.RWMutex
	seeded map[string]bool
}

var _ domain.Repository = (*Repository)(nil)

func NewRepository(dbMgr *dbpool.Manager) *Repository {
	return &Repository{
		dbMgr:  dbMgr,
		seeded: make(map[string]bool),
	}
}

func (r *Repository) ensureSeeded(ctx context.Context, dbName string) (*pgxpool.Pool, error) {
	pool, err := r.dbMgr.OpenServicePoolFS(ctx, authguard.ResolveDBName(ctx, dbName), serviceKey, migrations.FS)
	if err != nil {
		return nil, err
	}

	r.seedMu.RLock()
	done := r.seeded[dbName]
	r.seedMu.RUnlock()
	if done {
		return pool, nil
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(hashtext($1))`, "seed::"+serviceKey+"::"+dbName); err != nil {
		return nil, err
	}
	if err := sequences.EnsureTableSQL(ctx, tx, schemaName); err != nil {
		return nil, err
	}
	if strings.TrimSpace(dbName) != "db_demo_empresa" {
		if err := tx.Commit(ctx); err != nil {
			return nil, err
		}
		r.seedMu.Lock()
		r.seeded[dbName] = true
		r.seedMu.Unlock()
		return pool, nil
	}

	var hasAny bool
	if err := tx.QueryRow(ctx, `
		SELECT EXISTS(SELECT 1 FROM customers.tariffs)
		    OR EXISTS(SELECT 1 FROM customers.contracts)
		    OR EXISTS(SELECT 1 FROM customers.customers)
	`).Scan(&hasAny); err != nil {
		return nil, err
	}

	if !hasAny {
		seed := domain.InitialSeedBundle(time.Now())
		for _, t := range seed.Tariffs {
			if _, err := tx.Exec(ctx, `
				INSERT INTO customers.tariffs (id, code, name, discount_pct)
				VALUES ($1, $2, $3, $4)
				ON CONFLICT (id) DO NOTHING
			`, t.ID, t.Code, t.Name, t.DiscountPct); err != nil {
				return nil, err
			}
		}
		for _, c := range seed.Contracts {
			if _, err := tx.Exec(ctx, `
				INSERT INTO customers.contracts (id, code, name, entity_nit, tariff_id, tariff_name, budget_ceiling, consumed_amount, available_balance)
				VALUES ($1, $2, $3, $4, NULLIF($5, ''), $6, $7, $8, $9)
				ON CONFLICT (id) DO NOTHING
			`, c.ID, c.Code, c.Name, c.EntityNit, c.TariffID, c.TariffName, c.BudgetCeiling, c.ConsumedAmount, c.AvailableBalance); err != nil {
				return nil, err
			}
		}
		for _, cust := range seed.Customers {
			if _, err := tx.Exec(ctx, `
				INSERT INTO customers.customers (
					id, code, name, nit, phone, email, address,
					contract_id, contract_code, tariff_id, tariff_name, credit_limit, current_debt
				)
				VALUES ($1, $2, $3, $4, $5, $6, $7, NULLIF($8, ''), $9, NULLIF($10, ''), $11, $12, $13)
				ON CONFLICT (id) DO NOTHING
			`,
				cust.ID, cust.Code, cust.Name, cust.Nit, cust.Phone, cust.Email, cust.Address,
				cust.ContractID, cust.ContractCode, cust.TariffID, cust.TariffName, cust.CreditLimit, cust.CurrentDebt,
			); err != nil {
				return nil, err
			}
		}
		for _, rec := range seed.Receivables {
			if _, err := tx.Exec(ctx, `
				INSERT INTO customers.receivables (
					invoice_id, invoice_number, issue_date, customer_id, customer_name, customer_nit, invoice_total, pending_balance
				)
				VALUES ($1, $2, $3, NULLIF($4, ''), $5, $6, $7, $8)
				ON CONFLICT (invoice_id) DO NOTHING
			`,
				rec.InvoiceID, rec.InvoiceNumber, rec.IssueDate, rec.CustomerID,
				rec.CustomerName, rec.CustomerNit, rec.InvoiceTotal, rec.PendingBalance,
			); err != nil {
				return nil, err
			}
			for _, ab := range rec.Abonos {
				if _, err := tx.Exec(ctx, `
					INSERT INTO customers.abonos (id, invoice_id, recorded_at, amount, method, note)
					VALUES ($1, $2, $3, $4, $5, $6)
					ON CONFLICT (id) DO NOTHING
				`, ab.ID, rec.InvoiceID, ab.Date, ab.Amount, ab.Method, ab.Note); err != nil {
					return nil, err
				}
			}
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}

	r.seedMu.Lock()
	r.seeded[dbName] = true
	r.seedMu.Unlock()
	return pool, nil
}

func loadIdempotentPayload[T any](ctx context.Context, tx pgx.Tx, scopedKey string) (T, bool, error) {
	var zero T
	if scopedKey == "" {
		return zero, false, nil
	}
	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(hashtext($1))`, "idem::"+scopedKey); err != nil {
		return zero, false, err
	}
	var raw []byte
	err := tx.QueryRow(ctx, `SELECT payload::text FROM customers.idempotency_keys WHERE idem_key = $1`, scopedKey).Scan(&raw)
	if errors.Is(err, pgx.ErrNoRows) {
		return zero, false, nil
	}
	if err != nil {
		return zero, false, err
	}
	if err := json.Unmarshal(raw, &zero); err != nil {
		return zero, false, err
	}
	return zero, true, nil
}

func saveIdempotentPayload(ctx context.Context, tx pgx.Tx, scopedKey string, value any) error {
	if scopedKey == "" {
		return nil
	}
	raw, err := json.Marshal(value)
	if err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `
		INSERT INTO customers.idempotency_keys (idem_key, payload)
		VALUES ($1, $2::jsonb)
		ON CONFLICT (idem_key) DO NOTHING
	`, scopedKey, string(raw))
	return err
}

func (r *Repository) GetAll(ctx context.Context, dbName string) (domain.DirectorySnapshot, error) {
	pool, err := r.ensureSeeded(ctx, dbName)
	if err != nil {
		return domain.DirectorySnapshot{}, err
	}

	nextCust, err := sequences.PeekSQL(ctx, pool, schemaName, "CLI", domain.BaseCustomerSeq)
	if err != nil {
		return domain.DirectorySnapshot{}, err
	}
	nextCnt, err := sequences.PeekSQL(ctx, pool, schemaName, "CNV", domain.BaseContractSeq)
	if err != nil {
		return domain.DirectorySnapshot{}, err
	}
	nextTrf, err := sequences.PeekSQL(ctx, pool, schemaName, "TRF", domain.BaseTariffSeq)
	if err != nil {
		return domain.DirectorySnapshot{}, err
	}

	custRows, err := pool.Query(ctx, `
		SELECT id, code, name, nit, phone, email, address,
		       COALESCE(contract_id, ''), contract_code, COALESCE(tariff_id, ''), tariff_name,
		       credit_limit::float8, current_debt::float8
		FROM customers.customers
		ORDER BY created_at DESC, id ASC
	`)
	if err != nil {
		return domain.DirectorySnapshot{}, err
	}
	defer custRows.Close()

	customers := []domain.Customer{}
	for custRows.Next() {
		var c domain.Customer
		if err := custRows.Scan(
			&c.ID, &c.Code, &c.Name, &c.Nit, &c.Phone, &c.Email, &c.Address,
			&c.ContractID, &c.ContractCode, &c.TariffID, &c.TariffName,
			&c.CreditLimit, &c.CurrentDebt,
		); err != nil {
			return domain.DirectorySnapshot{}, err
		}
		customers = append(customers, c)
	}
	if err := custRows.Err(); err != nil {
		return domain.DirectorySnapshot{}, err
	}

	cntRows, err := pool.Query(ctx, `
		SELECT id, code, name, entity_nit, COALESCE(tariff_id, ''), tariff_name,
		       budget_ceiling::float8, consumed_amount::float8, available_balance::float8
		FROM customers.contracts
		ORDER BY created_at DESC, id ASC
	`)
	if err != nil {
		return domain.DirectorySnapshot{}, err
	}
	defer cntRows.Close()

	contracts := []domain.Contract{}
	for cntRows.Next() {
		var c domain.Contract
		if err := cntRows.Scan(
			&c.ID, &c.Code, &c.Name, &c.EntityNit, &c.TariffID, &c.TariffName,
			&c.BudgetCeiling, &c.ConsumedAmount, &c.AvailableBalance,
		); err != nil {
			return domain.DirectorySnapshot{}, err
		}
		contracts = append(contracts, c)
	}
	if err := cntRows.Err(); err != nil {
		return domain.DirectorySnapshot{}, err
	}

	trfRows, err := pool.Query(ctx, `
		SELECT id, code, name, discount_pct::float8
		FROM customers.tariffs
		ORDER BY created_at ASC, id ASC
	`)
	if err != nil {
		return domain.DirectorySnapshot{}, err
	}
	defer trfRows.Close()

	tariffs := []domain.Tariff{}
	for trfRows.Next() {
		var t domain.Tariff
		if err := trfRows.Scan(&t.ID, &t.Code, &t.Name, &t.DiscountPct); err != nil {
			return domain.DirectorySnapshot{}, err
		}
		tariffs = append(tariffs, t)
	}
	if err := trfRows.Err(); err != nil {
		return domain.DirectorySnapshot{}, err
	}

	recRows, err := pool.Query(ctx, `
		SELECT invoice_id, invoice_number, issue_date, COALESCE(customer_id, ''),
		       customer_name, customer_nit, invoice_total::float8, pending_balance::float8
		FROM customers.receivables
		WHERE pending_balance > 0
		ORDER BY created_at DESC, invoice_id DESC
	`)
	if err != nil {
		return domain.DirectorySnapshot{}, err
	}
	defer recRows.Close()

	pending := []domain.Receivable{}
	recIndex := make(map[string]int)
	invoiceIDs := make([]string, 0)
	for recRows.Next() {
		var rec domain.Receivable
		if err := recRows.Scan(
			&rec.InvoiceID, &rec.InvoiceNumber, &rec.IssueDate, &rec.CustomerID,
			&rec.CustomerName, &rec.CustomerNit, &rec.InvoiceTotal, &rec.PendingBalance,
		); err != nil {
			return domain.DirectorySnapshot{}, err
		}
		rec.Abonos = []domain.AbonoRecord{}
		recIndex[rec.InvoiceID] = len(pending)
		invoiceIDs = append(invoiceIDs, rec.InvoiceID)
		pending = append(pending, rec)
	}
	if err := recRows.Err(); err != nil {
		return domain.DirectorySnapshot{}, err
	}

	if len(invoiceIDs) > 0 {
		abRows, err := pool.Query(ctx, `
			SELECT id, invoice_id, recorded_at, amount::float8, method, note
			FROM customers.abonos
			WHERE invoice_id = ANY($1)
			ORDER BY created_at ASC, id ASC
		`, invoiceIDs)
		if err != nil {
			return domain.DirectorySnapshot{}, err
		}
		defer abRows.Close()

		for abRows.Next() {
			var invID string
			var ab domain.AbonoRecord
			if err := abRows.Scan(&ab.ID, &invID, &ab.Date, &ab.Amount, &ab.Method, &ab.Note); err != nil {
				return domain.DirectorySnapshot{}, err
			}
			if idx, ok := recIndex[invID]; ok {
				pending[idx].Abonos = append(pending[idx].Abonos, ab)
			}
		}
		if err := abRows.Err(); err != nil {
			return domain.DirectorySnapshot{}, err
		}
	}

	return domain.DirectorySnapshot{
		NextCustomerCode: nextCust,
		NextContractCode: nextCnt,
		NextTariffCode:   nextTrf,
		Customers:        customers,
		Contracts:        contracts,
		Tariffs:          tariffs,
		PendingInvoices:  pending,
	}, nil
}

func queryTariffTx(ctx context.Context, tx pgx.Tx, id string) (*domain.Tariff, error) {
	var t domain.Tariff
	err := tx.QueryRow(ctx, `
		SELECT id, code, name, discount_pct::float8
		FROM customers.tariffs
		WHERE id = $1
	`, id).Scan(&t.ID, &t.Code, &t.Name, &t.DiscountPct)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &t, nil
}
