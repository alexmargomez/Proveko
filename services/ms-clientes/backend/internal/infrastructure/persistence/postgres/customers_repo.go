package postgres

import (
	"context"
	"errors"
	"github.com/jackc/pgx/v5"
	"ms-clientes/internal/domain"
	"ms-clientes/internal/platform/apperr"
	"ms-clientes/internal/platform/sequences"
	"strings"
)

func queryContractTx(ctx context.Context, tx pgx.Tx, id string, forUpdate bool) (*domain.Contract, error) {
	sql := `
		SELECT id, code, name, entity_nit, COALESCE(tariff_id, ''), tariff_name,
		       budget_ceiling::float8, consumed_amount::float8, available_balance::float8
		FROM customers.contracts
		WHERE id = $1
	`
	if forUpdate {
		sql += " FOR UPDATE"
	}
	var c domain.Contract
	err := tx.QueryRow(ctx, sql, id).Scan(
		&c.ID, &c.Code, &c.Name, &c.EntityNit, &c.TariffID, &c.TariffName,
		&c.BudgetCeiling, &c.ConsumedAmount, &c.AvailableBalance,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func queryCustomerTx(ctx context.Context, tx pgx.Tx, id string, forUpdate bool) (*domain.Customer, error) {
	sql := `
		SELECT id, code, name, nit, phone, email, address,
		       COALESCE(contract_id, ''), contract_code, COALESCE(tariff_id, ''), tariff_name,
		       credit_limit::float8, current_debt::float8
		FROM customers.customers
		WHERE id = $1
	`
	if forUpdate {
		sql += " FOR UPDATE"
	}
	var c domain.Customer
	err := tx.QueryRow(ctx, sql, id).Scan(
		&c.ID, &c.Code, &c.Name, &c.Nit, &c.Phone, &c.Email, &c.Address,
		&c.ContractID, &c.ContractCode, &c.TariffID, &c.TariffName,
		&c.CreditLimit, &c.CurrentDebt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &c, nil
}

func queryReceivableTx(ctx context.Context, tx pgx.Tx, invoiceID string, forUpdate bool) (*domain.Receivable, error) {
	sql := `
		SELECT invoice_id, invoice_number, issue_date, COALESCE(customer_id, ''),
		       customer_name, customer_nit, invoice_total::float8, pending_balance::float8
		FROM customers.receivables
		WHERE invoice_id = $1
	`
	if forUpdate {
		sql += " FOR UPDATE"
	}
	var rec domain.Receivable
	err := tx.QueryRow(ctx, sql, invoiceID).Scan(
		&rec.InvoiceID, &rec.InvoiceNumber, &rec.IssueDate, &rec.CustomerID,
		&rec.CustomerName, &rec.CustomerNit, &rec.InvoiceTotal, &rec.PendingBalance,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	abRows, err := tx.Query(ctx, `
		SELECT id, recorded_at, amount::float8, method, note
		FROM customers.abonos
		WHERE invoice_id = $1
		ORDER BY created_at ASC, id ASC
	`, invoiceID)
	if err != nil {
		return nil, err
	}
	defer abRows.Close()

	rec.Abonos = []domain.AbonoRecord{}
	for abRows.Next() {
		var ab domain.AbonoRecord
		if err := abRows.Scan(&ab.ID, &ab.Date, &ab.Amount, &ab.Method, &ab.Note); err != nil {
			return nil, err
		}
		rec.Abonos = append(rec.Abonos, ab)
	}
	if err := abRows.Err(); err != nil {
		return nil, err
	}
	return &rec, nil
}

func (r *Repository) CreateCustomer(ctx context.Context, dbName, idemKey string, in domain.CreateCustomerInput) (domain.Customer, error) {
	pool, err := r.ensureSeeded(ctx, dbName)
	if err != nil {
		return domain.Customer{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.Customer{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var scopedIdem string
	if clean := strings.TrimSpace(idemKey); clean != "" {
		scopedIdem = "customer:" + clean
		if cached, found, err := loadIdempotentPayload[domain.Customer](ctx, tx, scopedIdem); err != nil {
			return domain.Customer{}, err
		} else if found {
			_ = tx.Commit(ctx)
			return cached, nil
		}
	}

	var nitExists bool
	if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM customers.customers WHERE LOWER(nit) = LOWER($1))`, strings.TrimSpace(in.Nit)).Scan(&nitExists); err != nil {
		return domain.Customer{}, err
	}
	if nitExists {
		return domain.Customer{}, apperr.Conflict("Ya existe un cliente registrado con ese NIT o documento")
	}

	var resolvedContract *domain.Contract
	if cntID := strings.TrimSpace(in.ContractID); cntID != "" {
		resolvedContract, err = queryContractTx(ctx, tx, cntID, false)
		if err != nil {
			return domain.Customer{}, err
		}
		if resolvedContract == nil {
			return domain.Customer{}, apperr.NotFound("El contrato comercial seleccionado no existe")
		}
	}

	var resolvedTariff *domain.Tariff
	if trfID := strings.TrimSpace(in.TariffID); trfID != "" {
		resolvedTariff, err = queryTariffTx(ctx, tx, trfID)
		if err != nil {
			return domain.Customer{}, err
		}
		if resolvedTariff == nil {
			return domain.Customer{}, apperr.NotFound("La tarifa comercial seleccionada no existe")
		}
	} else if resolvedContract != nil && resolvedContract.TariffID != "" {
		resolvedTariff, err = queryTariffTx(ctx, tx, resolvedContract.TariffID)
		if err != nil {
			return domain.Customer{}, err
		}
	}

	code, err := sequences.NextSQL(ctx, tx, schemaName, "CLI", domain.BaseCustomerSeq)
	if err != nil {
		return domain.Customer{}, err
	}
	created, err := domain.BuildCustomer(code, in, resolvedContract, resolvedTariff)
	if err != nil {
		return domain.Customer{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO customers.customers (
			id, code, name, nit, phone, email, address,
			contract_id, contract_code, tariff_id, tariff_name, credit_limit, current_debt
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, NULLIF($8, ''), $9, NULLIF($10, ''), $11, $12, $13)
	`,
		created.ID, created.Code, created.Name, created.Nit, created.Phone, created.Email, created.Address,
		created.ContractID, created.ContractCode, created.TariffID, created.TariffName, created.CreditLimit, created.CurrentDebt,
	); err != nil {
		return domain.Customer{}, err
	}

	if err := saveIdempotentPayload(ctx, tx, scopedIdem, created); err != nil {
		return domain.Customer{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return domain.Customer{}, err
	}
	return created, nil
}

func (r *Repository) DeleteCustomer(ctx context.Context, dbName, customerID string) error {
	pool, err := r.ensureSeeded(ctx, dbName)
	if err != nil {
		return err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanID := strings.TrimSpace(customerID)
	cust, err := queryCustomerTx(ctx, tx, cleanID, true)
	if err != nil {
		return err
	}
	if cust == nil {
		return apperr.NotFound("Cliente no encontrado")
	}
	if cust.CurrentDebt > 0 {
		return apperr.Conflict("No es posible eliminar un cliente con saldo pendiente en cartera")
	}

	var hasPending bool
	if err := tx.QueryRow(ctx, `
		SELECT EXISTS(SELECT 1 FROM customers.receivables WHERE customer_id = $1 AND pending_balance > 0)
	`, cleanID).Scan(&hasPending); err != nil {
		return err
	}
	if hasPending {
		return apperr.Conflict("No es posible eliminar un cliente con facturas pendientes por cobrar")
	}

	if _, err := tx.Exec(ctx, `DELETE FROM customers.customers WHERE id = $1`, cleanID); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (r *Repository) CreateTariff(ctx context.Context, dbName, idemKey string, in domain.CreateTariffInput) (domain.Tariff, error) {
	pool, err := r.ensureSeeded(ctx, dbName)
	if err != nil {
		return domain.Tariff{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.Tariff{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var scopedIdem string
	if clean := strings.TrimSpace(idemKey); clean != "" {
		scopedIdem = "tariff:" + clean
		if cached, found, err := loadIdempotentPayload[domain.Tariff](ctx, tx, scopedIdem); err != nil {
			return domain.Tariff{}, err
		} else if found {
			_ = tx.Commit(ctx)
			return cached, nil
		}
	}

	code, err := sequences.NextSQL(ctx, tx, schemaName, "TRF", domain.BaseTariffSeq)
	if err != nil {
		return domain.Tariff{}, err
	}
	created, err := domain.BuildTariff(code, in)
	if err != nil {
		return domain.Tariff{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO customers.tariffs (id, code, name, discount_pct)
		VALUES ($1, $2, $3, $4)
	`, created.ID, created.Code, created.Name, created.DiscountPct); err != nil {
		return domain.Tariff{}, err
	}

	if err := saveIdempotentPayload(ctx, tx, scopedIdem, created); err != nil {
		return domain.Tariff{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return domain.Tariff{}, err
	}
	return created, nil
}

func (r *Repository) CreateContract(ctx context.Context, dbName, idemKey string, in domain.CreateContractInput) (domain.Contract, error) {
	pool, err := r.ensureSeeded(ctx, dbName)
	if err != nil {
		return domain.Contract{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.Contract{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var scopedIdem string
	if clean := strings.TrimSpace(idemKey); clean != "" {
		scopedIdem = "contract:" + clean
		if cached, found, err := loadIdempotentPayload[domain.Contract](ctx, tx, scopedIdem); err != nil {
			return domain.Contract{}, err
		} else if found {
			_ = tx.Commit(ctx)
			return cached, nil
		}
	}

	var resolvedTariff *domain.Tariff
	if trfID := strings.TrimSpace(in.TariffID); trfID != "" {
		resolvedTariff, err = queryTariffTx(ctx, tx, trfID)
		if err != nil {
			return domain.Contract{}, err
		}
		if resolvedTariff == nil {
			return domain.Contract{}, apperr.NotFound("La tarifa asociada al contrato no existe")
		}
	}

	code, err := sequences.NextSQL(ctx, tx, schemaName, "CNV", domain.BaseContractSeq)
	if err != nil {
		return domain.Contract{}, err
	}
	created, err := domain.BuildContract(code, in, resolvedTariff)
	if err != nil {
		return domain.Contract{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO customers.contracts (
			id, code, name, entity_nit, tariff_id, tariff_name, budget_ceiling, consumed_amount, available_balance
		)
		VALUES ($1, $2, $3, $4, NULLIF($5, ''), $6, $7, $8, $9)
	`,
		created.ID, created.Code, created.Name, created.EntityNit, created.TariffID,
		created.TariffName, created.BudgetCeiling, created.ConsumedAmount, created.AvailableBalance,
	); err != nil {
		return domain.Contract{}, err
	}

	if err := saveIdempotentPayload(ctx, tx, scopedIdem, created); err != nil {
		return domain.Contract{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return domain.Contract{}, err
	}
	return created, nil
}
