package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"ms-facturacion/internal/domain"
	"ms-facturacion/internal/platform/authguard"
	"ms-facturacion/internal/platform/dbpool"
	"ms-facturacion/migrations"
	"strings"
	"sync"
	"time"
)

const (
	schemaName      = "invoicing"
	serviceKey      = "ms-facturacion"
	demoTenantDB    = "db_demo_empresa"
	baseInvoiceSeq  = 9012
	baseQuoteSeq    = 3011
	baseDraftInvSeq = 1000
	baseCreditSeq   = 1000
	baseDebitSeq    = 2000
	baseDraftNCSeq  = 100
	baseDraftNDSeq  = 200
)

func seqBasesForDB(dbName string) (invBase, quoteBase, draftInvBase, ncBase, ndBase int) {
	if strings.TrimSpace(dbName) == demoTenantDB || strings.TrimSpace(dbName) == "demo-empresa" || strings.TrimSpace(dbName) == "tenant-demo" {
		return baseInvoiceSeq, baseQuoteSeq, 1001, 1001, baseDebitSeq
	}
	return 0, 0, baseDraftInvSeq, baseCreditSeq, baseDebitSeq
}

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

func (r *Repository) openAndSeed(ctx context.Context, dbName string) (*pgxpool.Pool, error) {
	pool, err := r.dbMgr.OpenServicePoolFS(ctx, authguard.ResolveDBName(ctx, dbName), serviceKey, migrations.FS)
	if err != nil {
		return nil, err
	}
	if strings.TrimSpace(dbName) != demoTenantDB {
		return pool, nil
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

	var hasAny bool
	if err := tx.QueryRow(ctx, `
		SELECT EXISTS(SELECT 1 FROM invoicing.invoices)
		    OR EXISTS(SELECT 1 FROM invoicing.quotes)
	`).Scan(&hasAny); err != nil {
		return nil, err
	}

	if !hasAny {
		baseNow := time.Now()
		seedInvoices, seedQuotes := domain.DefaultSeedData(baseNow)
		seedNotes, seedTxs := domain.DefaultSeedFiscalData(baseNow, seedInvoices)

		for idx, inv := range seedInvoices {
			createdAt := baseNow.Add(-time.Duration(idx+1) * time.Minute)
			if err := upsertInvoiceTx(ctx, tx, inv, "", &createdAt); err != nil {
				return nil, err
			}
		}
		for _, q := range seedQuotes {
			if err := insertQuoteTx(ctx, tx, q); err != nil {
				return nil, err
			}
		}
		for idx, n := range seedNotes {
			createdAt := baseNow.Add(-time.Duration(idx+1) * time.Minute)
			if err := upsertAdjustmentNoteTx(ctx, tx, n, &createdAt); err != nil {
				return nil, err
			}
		}
		for _, dt := range seedTxs {
			if err := upsertDianTransmissionTx(ctx, tx, dt); err != nil {
				return nil, err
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

func upsertInvoiceTx(ctx context.Context, tx pgx.Tx, inv domain.Invoice, idemKey string, overrideCreatedAt *time.Time) error {
	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(hashtext($1))`, "idem::invoicing::"+cleanKey); err != nil {
			return err
		}
		var existingID string
		err := tx.QueryRow(ctx, `SELECT invoice_id FROM invoicing.idempotency_keys WHERE idem_key = $1`, cleanKey).Scan(&existingID)
		if err == nil && existingID != "" {
			return nil
		}
		if err != nil && !errors.Is(err, pgx.ErrNoRows) {
			return err
		}
	}

	metaBytes, err := json.Marshal(inv.WorkshopMeta)
	if err != nil {
		return err
	}
	createdAt := time.Now()
	if overrideCreatedAt != nil {
		createdAt = *overrideCreatedAt
	}
	invType := domain.InferInvoiceType(inv)
	docStatus := strings.TrimSpace(inv.DocStatus)
	if docStatus == "" {
		docStatus = domain.DocStatusConfirmada
	}

	_, err = tx.Exec(ctx, `
		INSERT INTO invoicing.invoices (
			id, invoice_type, doc_status, cufe, dian_status, issue_date, due_date, purchase_order_ref,
			customer_id, customer_name, customer_nit, customer_phone, customer_address, contract_id, discount_pct,
			vehicle_id, plate, mechanic_id, mechanic_name, workshop_meta,
			linked_room_id, linked_table_id, layout_variant,
			subtotal, discount_total, tax_total, total, credited_total, debited_total,
			payment_method, amount_paid, pending_balance, status, notes, actor, created_at
		) VALUES (
			$1, $2, $3, $4, $5, $6, $7, $8,
			$9, $10, $11, $12, $13, $14, $15,
			$16, $17, $18, $19, $20::jsonb,
			$21, $22, $23,
			$24, $25, $26, $27, $28, $29,
			$30, $31, $32, $33, $34, $35, $36
		)
		ON CONFLICT (id) DO UPDATE SET
			invoice_type       = EXCLUDED.invoice_type,
			doc_status         = EXCLUDED.doc_status,
			cufe               = EXCLUDED.cufe,
			dian_status        = EXCLUDED.dian_status,
			issue_date         = EXCLUDED.issue_date,
			due_date           = EXCLUDED.due_date,
			purchase_order_ref = EXCLUDED.purchase_order_ref,
			customer_id        = EXCLUDED.customer_id,
			customer_name      = EXCLUDED.customer_name,
			customer_nit       = EXCLUDED.customer_nit,
			customer_phone     = EXCLUDED.customer_phone,
			customer_address   = EXCLUDED.customer_address,
			contract_id        = EXCLUDED.contract_id,
			discount_pct       = EXCLUDED.discount_pct,
			vehicle_id         = EXCLUDED.vehicle_id,
			plate              = EXCLUDED.plate,
			mechanic_id        = EXCLUDED.mechanic_id,
			mechanic_name      = EXCLUDED.mechanic_name,
			workshop_meta      = EXCLUDED.workshop_meta,
			linked_room_id     = EXCLUDED.linked_room_id,
			linked_table_id    = EXCLUDED.linked_table_id,
			layout_variant     = EXCLUDED.layout_variant,
			subtotal           = EXCLUDED.subtotal,
			discount_total     = EXCLUDED.discount_total,
			tax_total          = EXCLUDED.tax_total,
			total              = EXCLUDED.total,
			credited_total     = EXCLUDED.credited_total,
			debited_total      = EXCLUDED.debited_total,
			payment_method     = EXCLUDED.payment_method,
			amount_paid        = EXCLUDED.amount_paid,
			pending_balance    = EXCLUDED.pending_balance,
			status             = EXCLUDED.status,
			notes              = EXCLUDED.notes,
			actor              = EXCLUDED.actor
	`,
		inv.ID, invType, docStatus, inv.CUFE, inv.DianStatus, inv.IssueDate, inv.DueDate, inv.PurchaseOrderRef,
		inv.CustomerID, inv.CustomerName, inv.CustomerNIT, inv.CustomerPhone, inv.CustomerAddress, inv.ContractID, inv.DiscountPct,
		inv.VehicleID, inv.Plate, inv.MechanicID, inv.MechanicName, string(metaBytes),
		inv.LinkedRoomID, inv.LinkedTableID, inv.LayoutVariant,
		inv.Subtotal, inv.DiscountTotal, inv.TaxTotal, inv.Total, inv.CreditedTotal, inv.DebitedTotal,
		inv.PaymentMethod, inv.AmountPaid, inv.PendingBalance, inv.Status, inv.Notes, inv.Actor, createdAt,
	)
	if err != nil {
		return err
	}

	if _, err := tx.Exec(ctx, `DELETE FROM invoicing.invoice_items WHERE invoice_id = $1`, inv.ID); err != nil {
		return err
	}

	for _, it := range inv.Items {
		_, err = tx.Exec(ctx, `
			INSERT INTO invoicing.invoice_items (
				invoice_id, product_id, code, description, item_type,
				quantity, unit_price, tax_pct, subtotal, worker_id, worker_name
			) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
		`,
			inv.ID, it.ProductID, it.Code, it.Description, it.ItemType,
			it.Quantity, it.UnitPrice, it.TaxPct, it.Subtotal, it.WorkerID, it.WorkerName,
		)
		if err != nil {
			return err
		}
	}

	if cleanKey != "" {
		_, err = tx.Exec(ctx, `
			INSERT INTO invoicing.idempotency_keys (idem_key, invoice_id)
			VALUES ($1, $2)
			ON CONFLICT (idem_key) DO NOTHING
		`, cleanKey, inv.ID)
		if err != nil {
			return err
		}
	}
	return nil
}

func upsertAdjustmentNoteTx(ctx context.Context, tx pgx.Tx, note domain.AdjustmentNote, overrideCreatedAt *time.Time) error {
	createdAt := time.Now()
	if overrideCreatedAt != nil {
		createdAt = *overrideCreatedAt
	}
	docStatus := strings.TrimSpace(note.DocStatus)
	if docStatus == "" {
		docStatus = domain.DocStatusConfirmada
	}

	_, err := tx.Exec(ctx, `
		INSERT INTO invoicing.adjustment_notes (
			id, note_kind, invoice_id, referenced_cufe, customer_id, customer_name, customer_nit,
			reason_code, reason_description, restock_inventory, doc_status,
			subtotal, tax_total, total, issue_date, actor, created_at
		) VALUES (
			$1, $2, $3, $4, $5, $6, $7,
			$8, $9, $10, $11,
			$12, $13, $14, $15, $16, $17
		)
		ON CONFLICT (id) DO UPDATE SET
			note_kind          = EXCLUDED.note_kind,
			invoice_id         = EXCLUDED.invoice_id,
			referenced_cufe    = EXCLUDED.referenced_cufe,
			customer_id        = EXCLUDED.customer_id,
			customer_name      = EXCLUDED.customer_name,
			customer_nit       = EXCLUDED.customer_nit,
			reason_code        = EXCLUDED.reason_code,
			reason_description = EXCLUDED.reason_description,
			restock_inventory  = EXCLUDED.restock_inventory,
			doc_status         = EXCLUDED.doc_status,
			subtotal           = EXCLUDED.subtotal,
			tax_total          = EXCLUDED.tax_total,
			total              = EXCLUDED.total,
			issue_date         = EXCLUDED.issue_date,
			actor              = EXCLUDED.actor
	`,
		note.ID, note.NoteKind, note.InvoiceID, note.ReferencedCUFE, note.CustomerID, note.CustomerName, note.CustomerNIT,
		note.ReasonCode, note.ReasonDescription, note.RestockInventory, docStatus,
		note.Subtotal, note.TaxTotal, note.Total, note.IssueDate, note.Actor, createdAt,
	)
	if err != nil {
		return err
	}

	if _, err := tx.Exec(ctx, `DELETE FROM invoicing.adjustment_note_items WHERE note_id = $1`, note.ID); err != nil {
		return err
	}
	for _, it := range note.Items {
		_, err = tx.Exec(ctx, `
			INSERT INTO invoicing.adjustment_note_items (
				note_id, product_id, code, description, item_type,
				quantity, unit_price, tax_pct, subtotal
			) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		`,
			note.ID, it.ProductID, it.Code, it.Description, it.ItemType,
			it.Quantity, it.UnitPrice, it.TaxPct, it.Subtotal,
		)
		if err != nil {
			return err
		}
	}
	return nil
}

func upsertDianTransmissionTx(ctx context.Context, tx pgx.Tx, dt domain.DianTransmission) error {
	docKind := strings.ToUpper(strings.TrimSpace(dt.DocumentKind))
	docID := strings.TrimSpace(dt.DocumentID)
	env := strings.TrimSpace(dt.Environment)
	if env == "" {
		env = "PRODUCCION"
	}
	stage := strings.TrimSpace(dt.DianStage)
	if stage == "" {
		stage = domain.DianStageSinEnviar
	}
	_, err := tx.Exec(ctx, `
		INSERT INTO invoicing.dian_transmissions (
			document_kind, document_id, dian_stage, cufe_or_cude, referenced_cufe,
			track_id, environment, sent_at, responded_at, rejection_code, rejection_message, attempts, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
		ON CONFLICT (document_kind, document_id) DO UPDATE SET
			dian_stage        = EXCLUDED.dian_stage,
			cufe_or_cude      = EXCLUDED.cufe_or_cude,
			referenced_cufe   = EXCLUDED.referenced_cufe,
			track_id          = EXCLUDED.track_id,
			environment       = EXCLUDED.environment,
			sent_at           = EXCLUDED.sent_at,
			responded_at      = EXCLUDED.responded_at,
			rejection_code    = EXCLUDED.rejection_code,
			rejection_message = EXCLUDED.rejection_message,
			attempts          = EXCLUDED.attempts,
			updated_at        = NOW()
	`,
		docKind, docID, stage, dt.CUFEOrCUDE, dt.ReferencedCUFE,
		dt.TrackID, env, dt.SentAt, dt.RespondedAt, dt.RejectionCode, dt.RejectionMessage, dt.Attempts,
	)
	return err
}

func insertQuoteTx(ctx context.Context, tx pgx.Tx, q domain.Quote) error {
	itemsBytes, err := json.Marshal(q.Items)
	if err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `
		INSERT INTO invoicing.quotes (
			id, created_at, customer_id, customer_name, customer_nit,
			valid_until, items_json, subtotal, tax_total, total, status, notes
		) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, $11, $12)
		ON CONFLICT (id) DO NOTHING
	`,
		q.ID, q.CreatedAt, q.CustomerID, q.CustomerName, q.CustomerNIT,
		q.ValidUntil, string(itemsBytes), q.Subtotal, q.TaxTotal, q.Total, q.Status, q.Notes,
	)
	return err
}
