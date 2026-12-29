package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"ms-facturacion/internal/domain"
	"ms-facturacion/internal/platform/apperr"
	"strings"
)

func (r *Repository) SaveAdjustmentNote(ctx context.Context, dbName, oldID string, note domain.AdjustmentNote) error {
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
	if cleanOld != "" && cleanOld != note.ID {
		if _, err := tx.Exec(ctx, `DELETE FROM invoicing.adjustment_notes WHERE id = $1`, cleanOld); err != nil {
			return err
		}
		docKind := domain.DocumentKindForNoteKind(note.NoteKind)
		if _, err := tx.Exec(ctx, `DELETE FROM invoicing.dian_transmissions WHERE document_kind = $1 AND document_id = $2`, docKind, cleanOld); err != nil {
			return err
		}
	}

	if err := upsertAdjustmentNoteTx(ctx, tx, note, nil); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (r *Repository) ListAdjustmentNotes(ctx context.Context, dbName string) ([]domain.AdjustmentNote, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return nil, err
	}
	return queryAdjustmentNotes(ctx, pool, "")
}

func queryAdjustmentNotes(ctx context.Context, pool *pgxpool.Pool, filterID string) ([]domain.AdjustmentNote, error) {
	var (
		rows pgx.Rows
		err  error
	)
	baseSQL := `
		SELECT
			id, note_kind, invoice_id, referenced_cufe, customer_id, customer_name, customer_nit,
			reason_code, reason_description, restock_inventory, doc_status,
			subtotal::float8, tax_total::float8, total::float8, issue_date, actor
		FROM invoicing.adjustment_notes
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

	notes := make([]domain.AdjustmentNote, 0)
	indexByID := make(map[string]int)
	ids := make([]string, 0)

	for rows.Next() {
		var n domain.AdjustmentNote
		if err := rows.Scan(
			&n.ID, &n.NoteKind, &n.InvoiceID, &n.ReferencedCUFE, &n.CustomerID, &n.CustomerName, &n.CustomerNIT,
			&n.ReasonCode, &n.ReasonDescription, &n.RestockInventory, &n.DocStatus,
			&n.Subtotal, &n.TaxTotal, &n.Total, &n.IssueDate, &n.Actor,
		); err != nil {
			return nil, err
		}
		n.Number = n.ID
		n.Items = []domain.InvoiceItem{}
		indexByID[n.ID] = len(notes)
		ids = append(ids, n.ID)
		notes = append(notes, n)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	if len(ids) == 0 {
		return notes, nil
	}

	itemRows, err := pool.Query(ctx, `
		SELECT
			note_id, product_id, code, description, item_type,
			quantity::float8, unit_price::float8, tax_pct::float8, subtotal::float8
		FROM invoicing.adjustment_note_items
		WHERE note_id = ANY($1)
		ORDER BY id ASC
	`, ids)
	if err != nil {
		return nil, err
	}
	defer itemRows.Close()

	for itemRows.Next() {
		var noteID string
		var it domain.InvoiceItem
		if err := itemRows.Scan(
			&noteID, &it.ProductID, &it.Code, &it.Description, &it.ItemType,
			&it.Quantity, &it.UnitPrice, &it.TaxPct, &it.Subtotal,
		); err != nil {
			return nil, err
		}
		if idx, ok := indexByID[noteID]; ok {
			notes[idx].Items = append(notes[idx].Items, it)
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
		WHERE document_kind IN ($1, $2) AND document_id = ANY($3)
	`, domain.DocKindCreditNote, domain.DocKindDebitNote, ids)
	if err != nil {
		return nil, err
	}
	defer txRows.Close()

	txByKey := make(map[string]domain.DianTransmission)
	for txRows.Next() {
		var dt domain.DianTransmission
		if err := txRows.Scan(
			&dt.DocumentKind, &dt.DocumentID, &dt.DianStage, &dt.CUFEOrCUDE, &dt.ReferencedCUFE,
			&dt.TrackID, &dt.Environment, &dt.SentAt, &dt.RespondedAt, &dt.RejectionCode, &dt.RejectionMessage, &dt.Attempts,
		); err != nil {
			return nil, err
		}
		txByKey[dt.DocumentKind+"::"+dt.DocumentID] = dt
	}
	if err := txRows.Err(); err != nil {
		return nil, err
	}

	for i := range notes {
		docKind := domain.DocumentKindForNoteKind(notes[i].NoteKind)
		var dtPtr *domain.DianTransmission
		if dt, ok := txByKey[docKind+"::"+notes[i].ID]; ok {
			dtCopy := dt
			dtPtr = &dtCopy
		}
		domain.HydrateAdjustmentNoteState(&notes[i], dtPtr)
	}

	return notes, nil
}

func (r *Repository) GetDianTransmission(ctx context.Context, dbName, documentKind, documentID string) (*domain.DianTransmission, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return nil, err
	}
	var dt domain.DianTransmission
	err = pool.QueryRow(ctx, `
		SELECT
			document_kind, document_id, dian_stage, cufe_or_cude, referenced_cufe,
			track_id, environment, sent_at, responded_at, rejection_code, rejection_message, attempts
		FROM invoicing.dian_transmissions
		WHERE document_kind = $1 AND document_id = $2
	`, strings.ToUpper(strings.TrimSpace(documentKind)), strings.TrimSpace(documentID)).Scan(
		&dt.DocumentKind, &dt.DocumentID, &dt.DianStage, &dt.CUFEOrCUDE, &dt.ReferencedCUFE,
		&dt.TrackID, &dt.Environment, &dt.SentAt, &dt.RespondedAt, &dt.RejectionCode, &dt.RejectionMessage, &dt.Attempts,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &dt, nil
}

func (r *Repository) UpsertDianTransmission(ctx context.Context, dbName string, dt domain.DianTransmission) error {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if err := upsertDianTransmissionTx(ctx, tx, dt); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (r *Repository) ListDianTransmissions(ctx context.Context, dbName string) ([]domain.DianTransmission, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return nil, err
	}
	rows, err := pool.Query(ctx, `
		SELECT
			document_kind, document_id, dian_stage, cufe_or_cude, referenced_cufe,
			track_id, environment, sent_at, responded_at, rejection_code, rejection_message, attempts
		FROM invoicing.dian_transmissions
		ORDER BY updated_at DESC, document_id DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]domain.DianTransmission, 0)
	for rows.Next() {
		var dt domain.DianTransmission
		if err := rows.Scan(
			&dt.DocumentKind, &dt.DocumentID, &dt.DianStage, &dt.CUFEOrCUDE, &dt.ReferencedCUFE,
			&dt.TrackID, &dt.Environment, &dt.SentAt, &dt.RespondedAt, &dt.RejectionCode, &dt.RejectionMessage, &dt.Attempts,
		); err != nil {
			return nil, err
		}
		out = append(out, dt)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return out, nil
}

func (r *Repository) CreateQuote(ctx context.Context, dbName string, quote domain.Quote) error {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if err := insertQuoteTx(ctx, tx, quote); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (r *Repository) ListQuotes(ctx context.Context, dbName string) ([]domain.Quote, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return nil, err
	}

	rows, err := pool.Query(ctx, `
		SELECT
			id, created_at, customer_id, customer_name, customer_nit,
			valid_until, items_json::text, subtotal::float8, tax_total::float8, total::float8,
			status, notes
		FROM invoicing.quotes
		ORDER BY id DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	quotes := make([]domain.Quote, 0)
	for rows.Next() {
		var q domain.Quote
		var itemsRaw []byte
		if err := rows.Scan(
			&q.ID, &q.CreatedAt, &q.CustomerID, &q.CustomerName, &q.CustomerNIT,
			&q.ValidUntil, &itemsRaw, &q.Subtotal, &q.TaxTotal, &q.Total,
			&q.Status, &q.Notes,
		); err != nil {
			return nil, err
		}
		q.Items = []domain.InvoiceItem{}
		if len(itemsRaw) > 0 {
			if err := json.Unmarshal(itemsRaw, &q.Items); err != nil {
				return nil, apperr.Internal("Error al decodificar ítems de cotización")
			}
		}
		quotes = append(quotes, q)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return quotes, nil
}

func (r *Repository) GetSummary(ctx context.Context, dbName string) (domain.SalesSummary, error) {
	invoices, err := r.ListInvoices(ctx, dbName)
	if err != nil {
		return domain.SalesSummary{}, err
	}
	quotes, err := r.ListQuotes(ctx, dbName)
	if err != nil {
		return domain.SalesSummary{}, err
	}
	return domain.ComputeSummary(invoices, len(quotes)), nil
}
