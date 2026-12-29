package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"ms-comandas/internal/domain"
	"ms-comandas/internal/platform/apperr"
	"ms-comandas/internal/platform/sequences"
	"strings"
	"time"
)

func (r *Repository) AddItemToTable(ctx context.Context, dbName, idemKey, tableID string, in domain.AddOrderItemInput) (domain.DiningTable, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.DiningTable{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.DiningTable{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM gastro.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "add:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.DiningTable
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.DiningTable{}, err
		}
	}

	in, err = resolveMenuDefaultsSQL(ctx, tx, in)
	if err != nil {
		return domain.DiningTable{}, err
	}

	tbl, err := loadTableForUpdate(ctx, tx, tableID)
	if err != nil {
		return domain.DiningTable{}, err
	}

	changedItem, merged, err := tbl.AddOrMergeItem(in)
	if err != nil {
		return domain.DiningTable{}, err
	}

	if strings.TrimSpace(tbl.OrderCode) == "" {
		ordSeq, err := sequences.NextSQL(ctx, tx, schemaName, "ORD", orderSeqBase(dbName))
		if err != nil {
			return domain.DiningTable{}, err
		}
		tbl.OrderCode = domain.FormatOrderCode(ordSeq)
	}

	if merged {
		if _, err := tx.Exec(ctx, `
			UPDATE gastro.table_items
			SET qty = $1, price = $2
			WHERE item_id = $3 AND table_id = $4
		`, changedItem.Qty, changedItem.Price, changedItem.ItemID, tbl.ID); err != nil {
			return domain.DiningTable{}, err
		}
	} else {
		if _, err := tx.Exec(ctx, `
			INSERT INTO gastro.table_items (item_id, table_id, product_id, name, qty, price, note)
			VALUES ($1, $2, $3, $4, $5, $6, $7)
		`, changedItem.ItemID, tbl.ID, changedItem.ProductID, changedItem.Name, changedItem.Qty, changedItem.Price, changedItem.Note); err != nil {
			return domain.DiningTable{}, err
		}
	}

	if _, err := tx.Exec(ctx, `
		UPDATE gastro.dining_tables
		SET status = $1, order_stage = $2, order_code = $3, opened_at = $4, total = $5, updated_at = NOW()
		WHERE id = $6
	`, tbl.Status, tbl.OrderStage, tbl.OrderCode, tbl.OpenedAt, tbl.Total, tbl.ID); err != nil {
		return domain.DiningTable{}, err
	}

	if cleanKey != "" {
		raw, err := json.Marshal(tbl)
		if err != nil {
			return domain.DiningTable{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO gastro.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "add:"+cleanKey, string(raw)); err != nil {
			return domain.DiningTable{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.DiningTable{}, err
	}
	return tbl, nil
}

func (r *Repository) RemoveItemFromTable(ctx context.Context, dbName, tableID, itemID string) (domain.DiningTable, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.DiningTable{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.DiningTable{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	tbl, err := loadTableForUpdate(ctx, tx, tableID)
	if err != nil {
		return domain.DiningTable{}, err
	}
	if err := tbl.RemoveItem(itemID); err != nil {
		return domain.DiningTable{}, err
	}

	if _, err := tx.Exec(ctx, `DELETE FROM gastro.table_items WHERE table_id = $1 AND item_id = $2`, tbl.ID, itemID); err != nil {
		return domain.DiningTable{}, err
	}
	if _, err := tx.Exec(ctx, `
		UPDATE gastro.dining_tables
		SET status = $1, order_stage = $2, order_code = $3, opened_at = $4, total = $5, updated_at = NOW()
		WHERE id = $6
	`, tbl.Status, tbl.OrderStage, tbl.OrderCode, tbl.OpenedAt, tbl.Total, tbl.ID); err != nil {
		return domain.DiningTable{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.DiningTable{}, err
	}
	return tbl, nil
}

func (r *Repository) SendToKitchen(ctx context.Context, dbName, tableID string) (domain.DiningTable, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.DiningTable{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.DiningTable{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	tbl, err := loadTableForUpdate(ctx, tx, tableID)
	if err != nil {
		return domain.DiningTable{}, err
	}
	if err := tbl.SendToKitchen(); err != nil {
		return domain.DiningTable{}, err
	}

	if _, err := tx.Exec(ctx, `
		UPDATE gastro.dining_tables
		SET status = $1, order_stage = $2, updated_at = NOW()
		WHERE id = $3
	`, tbl.Status, tbl.OrderStage, tbl.ID); err != nil {
		return domain.DiningTable{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.DiningTable{}, err
	}
	return tbl, nil
}

func (r *Repository) MarkReady(ctx context.Context, dbName, tableID string) (domain.DiningTable, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.DiningTable{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.DiningTable{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	tbl, err := loadTableForUpdate(ctx, tx, tableID)
	if err != nil {
		return domain.DiningTable{}, err
	}
	if err := tbl.MarkReady(); err != nil {
		return domain.DiningTable{}, err
	}

	if _, err := tx.Exec(ctx, `
		UPDATE gastro.dining_tables
		SET status = $1, order_stage = $2, updated_at = NOW()
		WHERE id = $3
	`, tbl.Status, tbl.OrderStage, tbl.ID); err != nil {
		return domain.DiningTable{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.DiningTable{}, err
	}
	return tbl, nil
}

func (r *Repository) AdvanceStage(ctx context.Context, dbName, tableID, stage string) (domain.DiningTable, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.DiningTable{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.DiningTable{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	tbl, err := loadTableForUpdate(ctx, tx, tableID)
	if err != nil {
		return domain.DiningTable{}, err
	}
	if err := tbl.SetStage(stage); err != nil {
		return domain.DiningTable{}, err
	}

	if _, err := tx.Exec(ctx, `
		UPDATE gastro.dining_tables
		SET status = $1, order_stage = $2, updated_at = NOW()
		WHERE id = $3
	`, tbl.Status, tbl.OrderStage, tbl.ID); err != nil {
		return domain.DiningTable{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.DiningTable{}, err
	}
	return tbl, nil
}

func (r *Repository) ClearInvoicedTable(ctx context.Context, dbName, idemKey, tableID, invoiceNumber string) (bool, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return false, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return false, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM gastro.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "clr:"+cleanKey).Scan(&raw)
		if err == nil {
			return true, nil
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return false, err
		}
	}

	var matchedID string
	var matchedChannel string
	err = tx.QueryRow(ctx, `
		SELECT id, channel FROM gastro.dining_tables
		WHERE id = $1 OR lower(name) = lower($1) OR (order_code <> '' AND lower(order_code) = lower($1))
		FOR UPDATE
	`, tableID).Scan(&matchedID, &matchedChannel)
	if errors.Is(err, pgx.ErrNoRows) {
		return false, apperr.NotFound("Mesa no encontrada")
	}
	if err != nil {
		return false, err
	}

	tbl, err := loadTableForUpdate(ctx, tx, matchedID)
	if err != nil {
		return false, err
	}
	if len(tbl.Items) > 0 || tbl.Total > 0 || strings.TrimSpace(tbl.OrderCode) != "" {
		hist := domain.BuildOrderHistoryRecord(tbl, invoiceNumber, time.Now())
		itemsRaw, err := json.Marshal(hist.Items)
		if err != nil {
			return false, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO gastro.order_history (
				id, order_code, channel, table_id, table_name, zone, waiter,
				customer_name, customer_phone, delivery_address, guests, payment_hint,
				opened_at, closed_at, invoice_number, status, total, items_json
			)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18::jsonb)
		`,
			hist.ID, hist.OrderCode, hist.Channel, hist.TableID, hist.TableName, hist.Zone, hist.Waiter,
			hist.CustomerName, hist.CustomerPhone, hist.DeliveryAddress, hist.Guests, hist.PaymentHint,
			hist.OpenedAt, hist.ClosedAt, hist.InvoiceNumber, hist.Status, hist.Total, string(itemsRaw),
		); err != nil {
			return false, err
		}
	}

	if _, err := tx.Exec(ctx, `DELETE FROM gastro.table_items WHERE table_id = $1`, matchedID); err != nil {
		return false, err
	}

	upperChannel := strings.ToUpper(strings.TrimSpace(matchedChannel))
	if upperChannel == domain.ChannelDomicilio || upperChannel == domain.ChannelParaLlevar {
		if _, err := tx.Exec(ctx, `DELETE FROM gastro.dining_tables WHERE id = $1`, matchedID); err != nil {
			return false, err
		}
	} else {
		if _, err := tx.Exec(ctx, `
			UPDATE gastro.dining_tables
			SET
				status = $1,
				order_stage = $2,
				order_code = '',
				customer_name = '',
				customer_phone = '',
				delivery_address = '',
				payment_hint = '',
				opened_at = '',
				total = 0,
				updated_at = NOW()
			WHERE id = $3
		`, domain.StatusLibre, domain.StageLibre, matchedID); err != nil {
			return false, err
		}
	}

	if cleanKey != "" {
		if _, err := tx.Exec(ctx, `
			INSERT INTO gastro.idempotency_keys (idem_key, response_json)
			VALUES ($1, '{"ok":true}'::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "clr:"+cleanKey); err != nil {
			return false, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return false, err
	}
	return true, nil
}
