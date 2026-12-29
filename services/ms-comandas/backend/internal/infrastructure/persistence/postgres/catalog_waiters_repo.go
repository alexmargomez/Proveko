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

func (r *Repository) CreateWaiter(ctx context.Context, dbName, idemKey string, in domain.CreateWaiterInput) (domain.Waiter, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.Waiter{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.Waiter{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM gastro.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "wtr:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.Waiter
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.Waiter{}, err
		}
	}

	code, err := sequences.NextSQL(ctx, tx, schemaName, "MSR", waiterSeqBase(dbName))
	if err != nil {
		return domain.Waiter{}, err
	}
	waiter, err := domain.BuildWaiter(code, in)
	if err != nil {
		return domain.Waiter{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO gastro.waiters (id, code, full_name, doc_id, phone, zone, shift, active)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
	`, waiter.ID, waiter.Code, waiter.FullName, waiter.DocID, waiter.Phone, waiter.Zone, waiter.Shift, waiter.Active); err != nil {
		return domain.Waiter{}, err
	}

	if cleanKey != "" {
		raw, err := json.Marshal(waiter)
		if err != nil {
			return domain.Waiter{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO gastro.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "wtr:"+cleanKey, string(raw)); err != nil {
			return domain.Waiter{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.Waiter{}, err
	}
	return waiter, nil
}

func (r *Repository) UpdateWaiter(ctx context.Context, dbName, waiterID string, in domain.UpdateWaiterInput) (domain.Waiter, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.Waiter{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.Waiter{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var waiter domain.Waiter
	err = tx.QueryRow(ctx, `
		SELECT id, code, full_name, doc_id, phone, zone, shift, active
		FROM gastro.waiters
		WHERE id = $1 OR lower(code) = lower($1)
		FOR UPDATE
	`, waiterID).Scan(&waiter.ID, &waiter.Code, &waiter.FullName, &waiter.DocID, &waiter.Phone, &waiter.Zone, &waiter.Shift, &waiter.Active)
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.Waiter{}, apperr.NotFound("Mesero no encontrado")
	}
	if err != nil {
		return domain.Waiter{}, err
	}

	if err := waiter.ApplyWaiterUpdate(in); err != nil {
		return domain.Waiter{}, err
	}

	if _, err := tx.Exec(ctx, `
		UPDATE gastro.waiters
		SET full_name = $1, doc_id = $2, phone = $3, zone = $4, shift = $5, active = $6
		WHERE id = $7
	`, waiter.FullName, waiter.DocID, waiter.Phone, waiter.Zone, waiter.Shift, waiter.Active, waiter.ID); err != nil {
		return domain.Waiter{}, err
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.Waiter{}, err
	}
	return waiter, nil
}

func (r *Repository) DeleteWaiter(ctx context.Context, dbName, waiterID string) error {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return err
	}

	cmd, err := pool.Exec(ctx, `
		DELETE FROM gastro.waiters
		WHERE id = $1 OR lower(code) = lower($1)
	`, waiterID)
	if err != nil {
		return err
	}
	if cmd.RowsAffected() == 0 {
		return apperr.NotFound("Mesero no encontrado")
	}
	return nil
}

func (r *Repository) CreateOrder(ctx context.Context, dbName, idemKey string, in domain.CreateOrderInput) (domain.DiningTable, error) {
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
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM gastro.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "ord:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.DiningTable
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.DiningTable{}, err
		}
	}

	norm, err := domain.ValidateCreateOrderInput(in)
	if err != nil {
		return domain.DiningTable{}, err
	}

	var result domain.DiningTable

	if norm.Channel == domain.ChannelMesa {
		tbl, err := loadTableForUpdate(ctx, tx, norm.TableID)
		if err != nil {
			return domain.DiningTable{}, err
		}
		ordSeq := ""
		if strings.TrimSpace(tbl.OrderCode) == "" {
			ordSeq, err = sequences.NextSQL(ctx, tx, schemaName, "ORD", orderSeqBase(dbName))
			if err != nil {
				return domain.DiningTable{}, err
			}
		}
		tbl.ApplyTableOrderMetadata(ordSeq, norm)

		for _, rawIt := range norm.Items {
			resolved, err := resolveMenuDefaultsSQL(ctx, tx, rawIt)
			if err != nil {
				return domain.DiningTable{}, err
			}
			changedItem, merged, err := tbl.AddOrMergeItem(resolved)
			if err != nil {
				return domain.DiningTable{}, err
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
		}

		tbl.OrderStage = domain.StageNueva
		tbl.Status = domain.StatusOcupada

		if _, err := tx.Exec(ctx, `
			UPDATE gastro.dining_tables
			SET
				waiter = $1,
				status = $2,
				total = $3,
				order_code = $4,
				channel = $5,
				order_stage = $6,
				customer_name = $7,
				customer_phone = $8,
				delivery_address = $9,
				guests = $10,
				payment_hint = $11,
				opened_at = $12,
				updated_at = NOW()
			WHERE id = $13
		`,
			tbl.Waiter, tbl.Status, tbl.Total, tbl.OrderCode, tbl.Channel, tbl.OrderStage,
			tbl.CustomerName, tbl.CustomerPhone, tbl.DeliveryAddress, tbl.Guests, tbl.PaymentHint, tbl.OpenedAt,
			tbl.ID,
		); err != nil {
			return domain.DiningTable{}, err
		}
		result = tbl
	} else {
		ordSeq, err := sequences.NextSQL(ctx, tx, schemaName, "ORD", orderSeqBase(dbName))
		if err != nil {
			return domain.DiningTable{}, err
		}
		ticket := domain.BuildStandaloneOrder(ordSeq, norm)
		for _, rawIt := range norm.Items {
			resolved, err := resolveMenuDefaultsSQL(ctx, tx, rawIt)
			if err != nil {
				return domain.DiningTable{}, err
			}
			if _, _, err := ticket.AddOrMergeItem(resolved); err != nil {
				return domain.DiningTable{}, err
			}
		}
		ticket.OrderStage = domain.StageNueva
		ticket.Status = domain.StatusOcupada

		if _, err := tx.Exec(ctx, `
			INSERT INTO gastro.dining_tables (
				id, name, zone, waiter, status, total,
				order_code, channel, order_stage, customer_name, customer_phone,
				delivery_address, guests, payment_hint, opened_at
			)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
		`,
			ticket.ID, ticket.Name, ticket.Zone, ticket.Waiter, ticket.Status, ticket.Total,
			ticket.OrderCode, ticket.Channel, ticket.OrderStage, ticket.CustomerName, ticket.CustomerPhone,
			ticket.DeliveryAddress, ticket.Guests, ticket.PaymentHint, ticket.OpenedAt,
		); err != nil {
			return domain.DiningTable{}, err
		}

		for _, it := range ticket.Items {
			if _, err := tx.Exec(ctx, `
				INSERT INTO gastro.table_items (item_id, table_id, product_id, name, qty, price, note)
				VALUES ($1, $2, $3, $4, $5, $6, $7)
			`, it.ItemID, ticket.ID, it.ProductID, it.Name, it.Qty, it.Price, it.Note); err != nil {
				return domain.DiningTable{}, err
			}
		}
		result = ticket
	}

	if cleanKey != "" {
		raw, err := json.Marshal(result)
		if err != nil {
			return domain.DiningTable{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO gastro.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "ord:"+cleanKey, string(raw)); err != nil {
			return domain.DiningTable{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.DiningTable{}, err
	}
	return result, nil
}
