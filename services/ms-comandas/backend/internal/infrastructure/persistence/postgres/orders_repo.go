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
)

func loadTableForUpdate(ctx context.Context, tx pgx.Tx, tableID string) (domain.DiningTable, error) {
	var t domain.DiningTable
	err := tx.QueryRow(ctx, `
		SELECT
			id, name, zone, waiter, status, total::float8,
			order_code, channel, order_stage, customer_name, customer_phone,
			delivery_address, guests, payment_hint, opened_at
		FROM gastro.dining_tables
		WHERE id = $1
		FOR UPDATE
	`, tableID).Scan(
		&t.ID, &t.Name, &t.Zone, &t.Waiter, &t.Status, &t.Total,
		&t.OrderCode, &t.Channel, &t.OrderStage, &t.CustomerName, &t.CustomerPhone,
		&t.DeliveryAddress, &t.Guests, &t.PaymentHint, &t.OpenedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.DiningTable{}, apperr.NotFound("Mesa no encontrada")
	}
	if err != nil {
		return domain.DiningTable{}, err
	}

	rows, err := tx.Query(ctx, `
		SELECT item_id, product_id, name, qty::float8, price::float8, note
		FROM gastro.table_items
		WHERE table_id = $1
		ORDER BY sort_order ASC, item_id ASC
	`, t.ID)
	if err != nil {
		return domain.DiningTable{}, err
	}
	defer rows.Close()

	t.Items = []domain.OrderItem{}
	for rows.Next() {
		var it domain.OrderItem
		if err := rows.Scan(&it.ItemID, &it.ProductID, &it.Name, &it.Qty, &it.Price, &it.Note); err != nil {
			return domain.DiningTable{}, err
		}
		t.Items = append(t.Items, it)
	}
	if err := rows.Err(); err != nil {
		return domain.DiningTable{}, err
	}
	t.NormalizeState()
	return t, nil
}

func resolveMenuDefaultsSQL(ctx context.Context, tx pgx.Tx, in domain.AddOrderItemInput) (domain.AddOrderItemInput, error) {
	if in.ProductID != "" && (strings.TrimSpace(in.Name) == "" || in.Price <= 0) {
		var mName string
		var mPrice float64
		err := tx.QueryRow(ctx, `
			SELECT name, sale_price::float8
			FROM gastro.menu_items
			WHERE id = $1 OR lower(code) = lower($1)
		`, in.ProductID).Scan(&mName, &mPrice)
		if err == nil {
			if strings.TrimSpace(in.Name) == "" {
				in.Name = mName
			}
			if in.Price <= 0 {
				in.Price = mPrice
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.AddOrderItemInput{}, err
		}
	}
	return in, nil
}

func (r *Repository) CreateTable(ctx context.Context, dbName, idemKey string, in domain.CreateTableInput) (domain.DiningTable, error) {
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
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM gastro.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "tbl:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.DiningTable
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.DiningTable{}, err
		}
	}

	code, err := sequences.NextSQL(ctx, tx, schemaName, "TBL", tableSeqBase(dbName))
	if err != nil {
		return domain.DiningTable{}, err
	}
	tbl, err := domain.BuildDiningTable(code, in)
	if err != nil {
		return domain.DiningTable{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO gastro.dining_tables (
			id, name, zone, waiter, status, total,
			order_code, channel, order_stage, customer_name, customer_phone,
			delivery_address, guests, payment_hint, opened_at
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
	`,
		tbl.ID, tbl.Name, tbl.Zone, tbl.Waiter, tbl.Status, tbl.Total,
		tbl.OrderCode, tbl.Channel, tbl.OrderStage, tbl.CustomerName, tbl.CustomerPhone,
		tbl.DeliveryAddress, tbl.Guests, tbl.PaymentHint, tbl.OpenedAt,
	); err != nil {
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
		`, "tbl:"+cleanKey, string(raw)); err != nil {
			return domain.DiningTable{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.DiningTable{}, err
	}
	return tbl, nil
}

func (r *Repository) UpdateTable(ctx context.Context, dbName, tableID string, in domain.UpdateTableInput) (domain.DiningTable, error) {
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
	if err := tbl.ApplyTableUpdate(in); err != nil {
		return domain.DiningTable{}, err
	}

	if _, err := tx.Exec(ctx, `
		UPDATE gastro.dining_tables
		SET name = $1, zone = $2, waiter = $3, guests = $4, updated_at = NOW()
		WHERE id = $5
	`, tbl.Name, tbl.Zone, tbl.Waiter, tbl.Guests, tbl.ID); err != nil {
		return domain.DiningTable{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.DiningTable{}, err
	}
	return tbl, nil
}

func (r *Repository) DeleteTable(ctx context.Context, dbName, tableID string) error {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	tbl, err := loadTableForUpdate(ctx, tx, tableID)
	if err != nil {
		return err
	}
	if len(tbl.Items) > 0 {
		return apperr.Conflict("No se puede eliminar una mesa con consumos activos; liquida o retira los platos primero")
	}

	if _, err := tx.Exec(ctx, `DELETE FROM gastro.dining_tables WHERE id = $1`, tbl.ID); err != nil {
		return err
	}

	return tx.Commit(ctx)
}

func (r *Repository) CreateMenuItem(ctx context.Context, dbName, idemKey string, in domain.CreateMenuItemInput) (domain.MenuItem, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.MenuItem{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.MenuItem{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM gastro.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "mnu:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.MenuItem
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.MenuItem{}, err
		}
	}

	code, err := sequences.NextSQL(ctx, tx, schemaName, "MNU", menuSeqBase(dbName))
	if err != nil {
		return domain.MenuItem{}, err
	}
	item, err := domain.BuildMenuItem(code, in)
	if err != nil {
		return domain.MenuItem{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO gastro.menu_items (id, code, name, category, sale_price, tax_pct)
		VALUES ($1, $2, $3, $4, $5, $6)
	`, item.ID, item.Code, item.Name, item.Category, item.SalePrice, item.TaxPct); err != nil {
		return domain.MenuItem{}, err
	}

	if cleanKey != "" {
		raw, err := json.Marshal(item)
		if err != nil {
			return domain.MenuItem{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO gastro.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "mnu:"+cleanKey, string(raw)); err != nil {
			return domain.MenuItem{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.MenuItem{}, err
	}
	return item, nil
}

func (r *Repository) UpdateMenuItem(ctx context.Context, dbName, itemID string, in domain.UpdateMenuItemInput) (domain.MenuItem, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.MenuItem{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.MenuItem{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var item domain.MenuItem
	err = tx.QueryRow(ctx, `
		SELECT id, code, name, category, sale_price::float8, tax_pct::float8
		FROM gastro.menu_items
		WHERE id = $1 OR lower(code) = lower($1)
		FOR UPDATE
	`, itemID).Scan(&item.ID, &item.Code, &item.Name, &item.Category, &item.SalePrice, &item.TaxPct)
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.MenuItem{}, apperr.NotFound("Plato o servicio no encontrado en la carta")
	}
	if err != nil {
		return domain.MenuItem{}, err
	}

	if err := item.ApplyMenuItemUpdate(in); err != nil {
		return domain.MenuItem{}, err
	}

	if _, err := tx.Exec(ctx, `
		UPDATE gastro.menu_items
		SET name = $1, category = $2, sale_price = $3, tax_pct = $4
		WHERE id = $5
	`, item.Name, item.Category, item.SalePrice, item.TaxPct, item.ID); err != nil {
		return domain.MenuItem{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.MenuItem{}, err
	}
	return item, nil
}

func (r *Repository) DeleteMenuItem(ctx context.Context, dbName, itemID string) error {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return err
	}

	cmd, err := pool.Exec(ctx, `
		DELETE FROM gastro.menu_items
		WHERE id = $1 OR lower(code) = lower($1)
	`, itemID)
	if err != nil {
		return err
	}
	if cmd.RowsAffected() == 0 {
		return apperr.NotFound("Plato o servicio no encontrado en la carta")
	}
	return nil
}
