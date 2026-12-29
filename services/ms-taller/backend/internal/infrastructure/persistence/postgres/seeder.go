package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"ms-taller/internal/domain"
	"ms-taller/internal/platform/money"
	"strings"
)

func (r *Repository) RegisterInvoicedOrderAndCommission(ctx context.Context, dbName string, in domain.InvoiceSyncInput) (domain.InvoiceSyncResult, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.InvoiceSyncResult{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.InvoiceSyncResult{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(in.IdempotencyKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM workshop.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "inv:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.InvoiceSyncResult
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.InvoiceSyncResult{}, err
		}
	}

	res := domain.InvoiceSyncResult{Ok: true}
	orderID := strings.TrimSpace(in.WorkOrderID)
	vehID := strings.TrimSpace(in.VehicleID)
	mechID := strings.TrimSpace(in.MechanicID)

	if orderID != "" {
		var ordVehID, ordWorkerID string
		err := tx.QueryRow(ctx, `
			SELECT vehicle_id, plate, vehicle_brand, current_km, next_oil_km, worker_id
			FROM workshop.work_orders
			WHERE id = $1
			FOR UPDATE
		`, orderID).Scan(&ordVehID, &res.Plate, &res.VehicleBrand, &res.CurrentKm, &res.NextOilKm, &ordWorkerID)
		if err == nil {
			if _, err := tx.Exec(ctx, `UPDATE workshop.work_orders SET status = $1 WHERE id = $2`, domain.OrderStatusEntregado, orderID); err != nil {
				return domain.InvoiceSyncResult{}, err
			}
			if vehID == "" {
				vehID = ordVehID
			}
			if mechID == "" {
				mechID = ordWorkerID
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.InvoiceSyncResult{}, err
		}
	}

	if res.Plate == "" && vehID != "" {
		err := tx.QueryRow(ctx, `
			SELECT plate, brand, current_km, next_oil_km
			FROM workshop.vehicles
			WHERE id = $1 OR plate = upper($1)
		`, vehID).Scan(&res.Plate, &res.VehicleBrand, &res.CurrentKm, &res.NextOilKm)
		if err != nil && !errors.Is(err, pgx.ErrNoRows) {
			return domain.InvoiceSyncResult{}, err
		}
	}

	if mechID != "" {
		var matchedID string
		var curGross float64
		err := tx.QueryRow(ctx, `
			SELECT id, name, total_day_gross::float8
			FROM workshop.workers
			WHERE id = $1 OR lower(code) = lower($1)
			FOR UPDATE
		`, mechID).Scan(&matchedID, &res.MechanicName, &curGross)
		if err == nil {
			if money.IsFinite(in.LaborGross) && in.LaborGross > 0 {
				newGross := money.RoundCents(curGross + in.LaborGross)
				if _, err := tx.Exec(ctx, `UPDATE workshop.workers SET total_day_gross = $1 WHERE id = $2`, newGross, matchedID); err != nil {
					return domain.InvoiceSyncResult{}, err
				}
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.InvoiceSyncResult{}, err
		}
	}

	if cleanKey != "" {
		raw, err := json.Marshal(res)
		if err != nil {
			return domain.InvoiceSyncResult{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO workshop.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "inv:"+cleanKey, string(raw)); err != nil {
			return domain.InvoiceSyncResult{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.InvoiceSyncResult{}, err
	}
	return res, nil
}
