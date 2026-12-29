package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"ms-facturacion/internal/domain"
	"ms-facturacion/internal/platform/apperr"
	"ms-facturacion/internal/platform/sequences"
	"strings"
)

func (r *Repository) PeekSequences(ctx context.Context, dbName string) (string, string, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return "", "", err
	}
	invBase, quoteBase, _, _, _ := seqBasesForDB(dbName)
	nextInv, err := sequences.PeekSQL(ctx, pool, schemaName, "FEVP", invBase)
	if err != nil {
		return "", "", err
	}
	nextQuote, err := sequences.PeekSQL(ctx, pool, schemaName, "COT", quoteBase)
	if err != nil {
		return "", "", err
	}
	return nextInv, nextQuote, nil
}

func (r *Repository) PeekNoteSequences(ctx context.Context, dbName string) (string, string, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return "", "", err
	}
	_, _, _, ncBase, ndBase := seqBasesForDB(dbName)
	nextNC, err := sequences.PeekSQL(ctx, pool, schemaName, "NC", ncBase)
	if err != nil {
		return "", "", err
	}
	nextND, err := sequences.PeekSQL(ctx, pool, schemaName, "ND", ndBase)
	if err != nil {
		return "", "", err
	}
	return nextNC, nextND, nil
}

func (r *Repository) ReserveInvoiceNumber(ctx context.Context, dbName string) (string, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return "", err
	}
	invBase, _, _, _, _ := seqBasesForDB(dbName)
	return sequences.NextSQL(ctx, pool, schemaName, "FEVP", invBase)
}

func (r *Repository) ReserveDraftInvoiceNumber(ctx context.Context, dbName string) (string, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return "", err
	}
	_, _, draftInvBase, _, _ := seqBasesForDB(dbName)
	return sequences.NextSQL(ctx, pool, schemaName, "BOR", draftInvBase)
}

func (r *Repository) ReserveQuoteNumber(ctx context.Context, dbName string) (string, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return "", err
	}
	_, quoteBase, _, _, _ := seqBasesForDB(dbName)
	return sequences.NextSQL(ctx, pool, schemaName, "COT", quoteBase)
}

func (r *Repository) ReserveCreditNoteNumber(ctx context.Context, dbName string) (string, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return "", err
	}
	_, _, _, ncBase, _ := seqBasesForDB(dbName)
	return sequences.NextSQL(ctx, pool, schemaName, "NC", ncBase)
}

func (r *Repository) ReserveDebitNoteNumber(ctx context.Context, dbName string) (string, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return "", err
	}
	_, _, _, _, ndBase := seqBasesForDB(dbName)
	return sequences.NextSQL(ctx, pool, schemaName, "ND", ndBase)
}

func (r *Repository) ReserveDraftNoteNumber(ctx context.Context, dbName string, noteKind string) (string, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return "", err
	}
	if strings.EqualFold(strings.TrimSpace(noteKind), domain.NoteKindDebit) {
		return sequences.NextSQL(ctx, pool, schemaName, "BND", baseDraftNDSeq)
	}
	return sequences.NextSQL(ctx, pool, schemaName, "BNC", baseDraftNCSeq)
}

func (r *Repository) FindInvoiceByIdempotencyKey(ctx context.Context, dbName, idemKey string) (*domain.Invoice, error) {
	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey == "" {
		return nil, nil
	}
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return nil, err
	}

	var invoiceID string
	err = pool.QueryRow(ctx, `SELECT invoice_id FROM invoicing.idempotency_keys WHERE idem_key = $1`, cleanKey).Scan(&invoiceID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	return r.GetInvoiceByID(ctx, dbName, invoiceID)
}

func (r *Repository) GetInvoiceByID(ctx context.Context, dbName, id string) (*domain.Invoice, error) {
	cleanID := strings.TrimSpace(id)
	if cleanID == "" {
		return nil, nil
	}
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return nil, err
	}
	invoices, err := queryInvoices(ctx, pool, cleanID)
	if err != nil {
		return nil, err
	}
	if len(invoices) == 0 {
		return nil, nil
	}
	found := invoices[0]
	return &found, nil
}

func (r *Repository) SaveInvoice(ctx context.Context, dbName string, inv domain.Invoice, idemKey string) error {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if err := upsertInvoiceTx(ctx, tx, inv, idemKey, nil); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (r *Repository) ReplaceInvoice(ctx context.Context, dbName, oldID string, inv domain.Invoice) error {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanOld := strings.TrimSpace(oldID)
	if cleanOld != "" && cleanOld != inv.ID {
		if _, err := tx.Exec(ctx, `DELETE FROM invoicing.invoices WHERE id = $1`, cleanOld); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `DELETE FROM invoicing.dian_transmissions WHERE document_kind = $1 AND document_id = $2`, domain.DocKindInvoice, cleanOld); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `UPDATE invoicing.idempotency_keys SET invoice_id = $1 WHERE invoice_id = $2`, inv.ID, cleanOld); err != nil {
			return err
		}
	}

	if err := upsertInvoiceTx(ctx, tx, inv, "", nil); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (r *Repository) ListInvoices(ctx context.Context, dbName string) ([]domain.Invoice, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return nil, err
	}
	return queryInvoices(ctx, pool, "")
}

func queryInvoices(ctx context.Context, pool *pgxpool.Pool, filterID string) ([]domain.Invoice, error) {
	var (
		rows pgx.Rows
		err  error
	)
	baseSQL := `
		SELECT
			id, invoice_type, doc_status, cufe, dian_status, issue_date, due_date, purchase_order_ref,
			customer_id, customer_name, customer_nit, customer_phone, customer_address, contract_id, discount_pct::float8,
			vehicle_id, plate, mechanic_id, mechanic_name, workshop_meta::text,
			linked_room_id, linked_table_id, layout_variant,
			subtotal::float8, discount_total::float8, tax_total::float8, total::float8, credited_total::float8, debited_total::float8,
			payment_method, amount_paid::float8, pending_balance::float8, status, notes, actor
		FROM invoicing.invoices
	`
	if filterID != "" {
		rows, err = pool.Query(ctx, baseSQL+` WHERE id = $1`, filterID)
	} else {
		rows, err = pool.Query(ctx, baseSQL+` ORDER BY created_at DESC, id DESC`)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	invoices := make([]domain.Invoice, 0)
	indexByID := make(map[string]int)
	ids := make([]string, 0)

	for rows.Next() {
		var inv domain.Invoice
		var metaRaw []byte
		if err := rows.Scan(
			&inv.ID, &inv.InvoiceType, &inv.DocStatus, &inv.CUFE, &inv.DianStatus, &inv.IssueDate, &inv.DueDate, &inv.PurchaseOrderRef,
			&inv.CustomerID, &inv.CustomerName, &inv.CustomerNIT, &inv.CustomerPhone, &inv.CustomerAddress, &inv.ContractID, &inv.DiscountPct,
			&inv.VehicleID, &inv.Plate, &inv.MechanicID, &inv.MechanicName, &metaRaw,
			&inv.LinkedRoomID, &inv.LinkedTableID, &inv.LayoutVariant,
			&inv.Subtotal, &inv.DiscountTotal, &inv.TaxTotal, &inv.Total, &inv.CreditedTotal, &inv.DebitedTotal,
			&inv.PaymentMethod, &inv.AmountPaid, &inv.PendingBalance, &inv.Status, &inv.Notes, &inv.Actor,
		); err != nil {
			return nil, err
		}
		inv.Number = inv.ID
		inv.Date = inv.IssueDate
		inv.Items = []domain.InvoiceItem{}
		if len(metaRaw) > 0 {
			if err := json.Unmarshal(metaRaw, &inv.WorkshopMeta); err != nil {
				return nil, apperr.Internal("Error al decodificar metadatos operativos de la factura")
			}
		}
		indexByID[inv.ID] = len(invoices)
		ids = append(ids, inv.ID)
		invoices = append(invoices, inv)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if len(ids) == 0 {
		return invoices, nil
	}

	itemRows, err := pool.Query(ctx, `
		SELECT
			invoice_id, product_id, code, description, item_type,
			quantity::float8, unit_price::float8, tax_pct::float8, subtotal::float8,
			worker_id, worker_name
		FROM invoicing.invoice_items
		WHERE invoice_id = ANY($1)
		ORDER BY id ASC
	`, ids)
	if err != nil {
		return nil, err
	}
	defer itemRows.Close()

	for itemRows.Next() {
		var invID string
		var it domain.InvoiceItem
		if err := itemRows.Scan(
			&invID, &it.ProductID, &it.Code, &it.Description, &it.ItemType,
			&it.Quantity, &it.UnitPrice, &it.TaxPct, &it.Subtotal,
			&it.WorkerID, &it.WorkerName,
		); err != nil {
			return nil, err
		}
		if idx, ok := indexByID[invID]; ok {
			invoices[idx].Items = append(invoices[idx].Items, it)
		}
	}
	if err := itemRows.Err(); err != nil {
		return nil, err
	}

	txRows, err := pool.Query(ctx, `
		SELECT
			document_kind, document_id, dian_stage, cufe_or_cude, referenced_cufe,
			track_id, environment, sent_at, responded_at, rejection_code, rejection_message, attempts
		FROM invoicing.dian_transmissions
		WHERE document_kind = $1 AND document_id = ANY($2)
	`, domain.DocKindInvoice, ids)
	if err != nil {
		return nil, err
	}
	defer txRows.Close()

	txByDocID := make(map[string]domain.DianTransmission)
	for txRows.Next() {
		var dt domain.DianTransmission
		if err := txRows.Scan(
			&dt.DocumentKind, &dt.DocumentID, &dt.DianStage, &dt.CUFEOrCUDE, &dt.ReferencedCUFE,
			&dt.TrackID, &dt.Environment, &dt.SentAt, &dt.RespondedAt, &dt.RejectionCode, &dt.RejectionMessage, &dt.Attempts,
		); err != nil {
			return nil, err
		}
		txByDocID[dt.DocumentID] = dt
	}
	if err := txRows.Err(); err != nil {
		return nil, err
	}

	for i := range invoices {
		var dtPtr *domain.DianTransmission
		if dt, ok := txByDocID[invoices[i].ID]; ok {
			dtCopy := dt
			dtPtr = &dtCopy
		}
		domain.HydrateInvoiceState(&invoices[i], dtPtr)
	}

	return invoices, nil
}

func (r *Repository) GetAdjustmentNoteByID(ctx context.Context, dbName, id string) (*domain.AdjustmentNote, error) {
	cleanID := strings.TrimSpace(id)
	if cleanID == "" {
		return nil, nil
	}
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return nil, err
	}
	notes, err := queryAdjustmentNotes(ctx, pool, cleanID)
	if err != nil {
		return nil, err
	}
	if len(notes) == 0 {
		return nil, nil
	}
	found := notes[0]
	return &found, nil
}
