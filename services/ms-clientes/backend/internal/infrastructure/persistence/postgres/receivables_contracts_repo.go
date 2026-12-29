package postgres

import (
	"context"
	"ms-clientes/internal/domain"
	"ms-clientes/internal/platform/apperr"
	"ms-clientes/internal/platform/sequences"
	"strings"
	"time"
)

func (r *Repository) RegisterAbono(ctx context.Context, dbName, idemKey, invoiceID string, in domain.RegisterAbonoInput) (domain.Receivable, error) {
	pool, err := r.ensureSeeded(ctx, dbName)
	if err != nil {
		return domain.Receivable{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.Receivable{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var scopedIdem string
	if clean := strings.TrimSpace(idemKey); clean != "" {
		scopedIdem = "abono:" + clean
		if cached, found, err := loadIdempotentPayload[domain.Receivable](ctx, tx, scopedIdem); err != nil {
			return domain.Receivable{}, err
		} else if found {
			_ = tx.Commit(ctx)
			return cached, nil
		}
	}

	cleanInvID := strings.TrimSpace(invoiceID)
	rec, err := queryReceivableTx(ctx, tx, cleanInvID, true)
	if err != nil {
		return domain.Receivable{}, err
	}
	if rec == nil {
		return domain.Receivable{}, apperr.NotFound("Factura o cuenta por cobrar no encontrada")
	}

	var cust *domain.Customer
	if rec.CustomerID != "" {
		cust, err = queryCustomerTx(ctx, tx, rec.CustomerID, true)
		if err != nil {
			return domain.Receivable{}, err
		}
	}

	abonoCode, err := sequences.NextSQL(ctx, tx, schemaName, "ABN", domain.BaseAbonoSeq)
	if err != nil {
		return domain.Receivable{}, err
	}

	updatedRec, updatedCust, abonoRecord, err := domain.ApplyAbono(*rec, cust, abonoCode, in, time.Now())
	if err != nil {
		return domain.Receivable{}, err
	}

	if _, err := tx.Exec(ctx, `
		UPDATE customers.receivables
		SET pending_balance = $2
		WHERE invoice_id = $1
	`, updatedRec.InvoiceID, updatedRec.PendingBalance); err != nil {
		return domain.Receivable{}, err
	}

	if updatedCust != nil {
		if _, err := tx.Exec(ctx, `
			UPDATE customers.customers
			SET current_debt = $2
			WHERE id = $1
		`, updatedCust.ID, updatedCust.CurrentDebt); err != nil {
			return domain.Receivable{}, err
		}
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO customers.abonos (id, invoice_id, recorded_at, amount, method, note)
		VALUES ($1, $2, $3, $4, $5, $6)
	`, abonoRecord.ID, updatedRec.InvoiceID, abonoRecord.Date, abonoRecord.Amount, abonoRecord.Method, abonoRecord.Note); err != nil {
		return domain.Receivable{}, err
	}

	if err := saveIdempotentPayload(ctx, tx, scopedIdem, updatedRec); err != nil {
		return domain.Receivable{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return domain.Receivable{}, err
	}
	return updatedRec, nil
}

func (r *Repository) ResolveCommercialTerms(ctx context.Context, dbName, customerID, contractID string) (domain.CommercialTerms, error) {
	pool, err := r.ensureSeeded(ctx, dbName)
	if err != nil {
		return domain.CommercialTerms{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.CommercialTerms{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var cust *domain.Customer
	if cleanCust := strings.TrimSpace(customerID); cleanCust != "" {
		cust, err = queryCustomerTx(ctx, tx, cleanCust, false)
		if err != nil {
			return domain.CommercialTerms{}, err
		}
		if cust == nil {
			return domain.CommercialTerms{}, apperr.NotFound("Cliente no encontrado")
		}
	}

	var cnt *domain.Contract
	effectiveCntID := strings.TrimSpace(contractID)
	if effectiveCntID != "" {
		cnt, err = queryContractTx(ctx, tx, effectiveCntID, false)
		if err != nil {
			return domain.CommercialTerms{}, err
		}
		if cnt == nil {
			return domain.CommercialTerms{}, apperr.NotFound("Contrato comercial no encontrado")
		}
	} else if cust != nil && cust.ContractID != "" {
		cnt, err = queryContractTx(ctx, tx, cust.ContractID, false)
		if err != nil {
			return domain.CommercialTerms{}, err
		}
	}

	var discountPct float64
	tariffID := ""
	if cnt != nil && cnt.TariffID != "" {
		tariffID = cnt.TariffID
	} else if cust != nil && cust.TariffID != "" {
		tariffID = cust.TariffID
	}
	if tariffID != "" {
		trf, err := queryTariffTx(ctx, tx, tariffID)
		if err != nil {
			return domain.CommercialTerms{}, err
		}
		if trf != nil {
			discountPct = trf.DiscountPct
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.CommercialTerms{}, err
	}

	var out domain.CommercialTerms
	if cust != nil {
		out.CustomerID = cust.ID
		out.CustomerName = cust.Name
		out.CustomerNit = cust.Nit
		out.CustomerPhone = cust.Phone
		out.CustomerAddress = cust.Address
	} else if cnt != nil {
		out.CustomerName = cnt.Name
		out.CustomerNit = cnt.EntityNit
	}
	if cnt != nil {
		out.ContractID = cnt.ID
		out.ContractCode = cnt.Code
	}
	out.DiscountPct = discountPct
	return out, nil
}

func (r *Repository) ApplyReceivableDelta(ctx context.Context, dbName string, in domain.ReceivableDeltaInput, enforceCreditLimit bool) (domain.ReceivableDeltaResult, error) {
	pool, err := r.ensureSeeded(ctx, dbName)
	if err != nil {
		return domain.ReceivableDeltaResult{}, err
	}

	validated, err := domain.ValidateReceivableDelta(in)
	if err != nil {
		return domain.ReceivableDeltaResult{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.ReceivableDeltaResult{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var scopedIdem string
	if validated.IdempotencyKey != "" {
		scopedIdem = "delta:" + validated.IdempotencyKey
		if cached, found, err := loadIdempotentPayload[domain.ReceivableDeltaResult](ctx, tx, scopedIdem); err != nil {
			return domain.ReceivableDeltaResult{}, err
		} else if found {
			_ = tx.Commit(ctx)
			return cached, nil
		}
	}

	var cust *domain.Customer
	if validated.CustomerID != "" {
		cust, err = queryCustomerTx(ctx, tx, validated.CustomerID, true)
		if err != nil {
			return domain.ReceivableDeltaResult{}, err
		}
		if cust == nil {
			return domain.ReceivableDeltaResult{}, apperr.NotFound("Cliente no encontrado")
		}
		if err := domain.EvaluateCreditLimit(*cust, validated.DebtDelta, enforceCreditLimit); err != nil {
			return domain.ReceivableDeltaResult{}, err
		}
	}

	effectiveContractID := validated.ContractID
	if effectiveContractID == "" && validated.ContractConsumedDelta != 0 && cust != nil {
		effectiveContractID = cust.ContractID
	}

	var cnt *domain.Contract
	if effectiveContractID != "" {
		cnt, err = queryContractTx(ctx, tx, effectiveContractID, true)
		if err != nil {
			return domain.ReceivableDeltaResult{}, err
		}
		if cnt == nil && validated.ContractID != "" {
			return domain.ReceivableDeltaResult{}, apperr.NotFound("Contrato comercial no encontrado")
		}
		if cnt != nil {
			if err := domain.EvaluateContractCeiling(*cnt, validated.ContractConsumedDelta); err != nil {
				return domain.ReceivableDeltaResult{}, err
			}
		}
	}

	var res domain.ReceivableDeltaResult
	res.Ok = true

	if cust != nil {
		cust.CurrentDebt = domain.ComputeUpdatedDebt(cust.CurrentDebt, validated.DebtDelta)
		if _, err := tx.Exec(ctx, `
			UPDATE customers.customers
			SET current_debt = $2
			WHERE id = $1
		`, cust.ID, cust.CurrentDebt); err != nil {
			return domain.ReceivableDeltaResult{}, err
		}
		res.CustomerName = cust.Name
		res.CustomerNit = cust.Nit
		res.UpdatedDebt = cust.CurrentDebt

		if validated.DebtDelta != 0 {
			lookupInvID := validated.InvoiceID
			if lookupInvID == "" {
				lookupInvID = validated.InvoiceNumber
			}
			var existingRec *domain.Receivable
			if lookupInvID != "" {
				existingRec, err = queryReceivableTx(ctx, tx, lookupInvID, true)
				if err != nil {
					return domain.ReceivableDeltaResult{}, err
				}
			}
			nextRec := domain.BuildOrUpdateReceivable(existingRec, *cust, validated, time.Now())
			if nextRec != nil {
				if existingRec != nil {
					if _, err := tx.Exec(ctx, `
						UPDATE customers.receivables
						SET invoice_total = $2, pending_balance = $3
						WHERE invoice_id = $1
					`, nextRec.InvoiceID, nextRec.InvoiceTotal, nextRec.PendingBalance); err != nil {
						return domain.ReceivableDeltaResult{}, err
					}
				} else {
					if _, err := tx.Exec(ctx, `
						INSERT INTO customers.receivables (
							invoice_id, invoice_number, issue_date, customer_id,
							customer_name, customer_nit, invoice_total, pending_balance
						)
						VALUES ($1, $2, $3, NULLIF($4, ''), $5, $6, $7, $8)
					`,
						nextRec.InvoiceID, nextRec.InvoiceNumber, nextRec.IssueDate, nextRec.CustomerID,
						nextRec.CustomerName, nextRec.CustomerNit, nextRec.InvoiceTotal, nextRec.PendingBalance,
					); err != nil {
						return domain.ReceivableDeltaResult{}, err
					}
				}
			}
		}
	} else if cnt != nil {
		res.CustomerName = cnt.Name
		res.CustomerNit = cnt.EntityNit
	}

	if cnt != nil && validated.ContractConsumedDelta != 0 {
		consumed, avail := domain.ComputeUpdatedContractBalances(
			cnt.BudgetCeiling,
			cnt.ConsumedAmount,
			validated.ContractConsumedDelta,
		)
		if _, err := tx.Exec(ctx, `
			UPDATE customers.contracts
			SET consumed_amount = $2, available_balance = $3
			WHERE id = $1
		`, cnt.ID, consumed, avail); err != nil {
			return domain.ReceivableDeltaResult{}, err
		}
	}

	if err := saveIdempotentPayload(ctx, tx, scopedIdem, res); err != nil {
		return domain.ReceivableDeltaResult{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return domain.ReceivableDeltaResult{}, err
	}
	return res, nil
}
