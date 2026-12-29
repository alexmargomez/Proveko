package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"ms-taller/internal/domain"
	"ms-taller/internal/platform/apperr"
	"ms-taller/internal/platform/sequences"
	"strings"
	"time"
)

func (r *Repository) CreateWorkOrder(ctx context.Context, dbName, idemKey string, in domain.CreateWorkOrderInput) (domain.WorkOrder, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.WorkOrder{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.WorkOrder{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM workshop.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "ord:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.WorkOrder
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.WorkOrder{}, err
		}
	}

	var veh domain.Vehicle
	err = tx.QueryRow(ctx, `
		SELECT id, plate, brand, vehicle_type, customer_id, customer_name, current_km, next_oil_km, soat_expiry
		FROM workshop.vehicles
		WHERE id = $1 OR plate = upper($1)
		FOR UPDATE
	`, in.VehicleID).Scan(
		&veh.ID, &veh.Plate, &veh.Brand, &veh.VehicleType, &veh.CustomerID, &veh.CustomerName,
		&veh.CurrentKm, &veh.NextOilKm, &veh.SoatExpiry,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.WorkOrder{}, apperr.NotFound("Vehículo no encontrado")
	}
	if err != nil {
		return domain.WorkOrder{}, err
	}

	var workerName string
	if strings.TrimSpace(in.WorkerID) != "" {
		var resolvedID string
		err := tx.QueryRow(ctx, `
			SELECT id, name FROM workshop.workers WHERE id = $1 OR lower(code) = lower($1)
		`, in.WorkerID).Scan(&resolvedID, &workerName)
		if err == nil {
			in.WorkerID = resolvedID
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.WorkOrder{}, err
		}
	}

	now := time.Now()
	code, err := sequences.NextSQL(ctx, tx, schemaName, "OT", seqBase(dbName, demoBaseOrderSeq, baseOrderSeq))
	if err != nil {
		return domain.WorkOrder{}, err
	}
	order, err := domain.BuildWorkOrder(code, in, &veh, workerName, now)
	if err != nil {
		return domain.WorkOrder{}, err
	}

	if _, err := tx.Exec(ctx, `
		UPDATE workshop.vehicles
		SET current_km = $1, next_oil_km = $2
		WHERE id = $3
	`, veh.CurrentKm, veh.NextOilKm, veh.ID); err != nil {
		return domain.WorkOrder{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO workshop.work_orders (
			id, created_at, customer_id, customer_name, vehicle_id, plate, vehicle_brand,
			current_km, next_oil_km, worker_id, worker_name, status, service_desc, total_estimated
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
	`, order.ID, now, order.CustomerID, order.CustomerName, order.VehicleID, order.Plate, order.VehicleBrand,
		order.CurrentKm, order.NextOilKm, order.WorkerID, order.WorkerName, order.Status, order.ServiceDesc, order.TotalEstimated,
	); err != nil {
		return domain.WorkOrder{}, err
	}

	if cleanKey != "" {
		raw, err := json.Marshal(order)
		if err != nil {
			return domain.WorkOrder{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO workshop.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "ord:"+cleanKey, string(raw)); err != nil {
			return domain.WorkOrder{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.WorkOrder{}, err
	}
	return order, nil
}

func (r *Repository) AdvanceWorkOrderStage(ctx context.Context, dbName, orderID, requestedStatus string) (domain.WorkOrder, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.WorkOrder{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.WorkOrder{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var o domain.WorkOrder
	err = tx.QueryRow(ctx, `
		SELECT id, to_char(created_at, 'YYYY-MM-DD HH24:MI'), customer_id, customer_name,
		       vehicle_id, plate, vehicle_brand, current_km, next_oil_km,
		       worker_id, worker_name, status, service_desc, total_estimated::float8
		FROM workshop.work_orders
		WHERE id = $1
		FOR UPDATE
	`, orderID).Scan(
		&o.ID, &o.CreatedAt, &o.CustomerID, &o.CustomerName,
		&o.VehicleID, &o.Plate, &o.VehicleBrand, &o.CurrentKm, &o.NextOilKm,
		&o.WorkerID, &o.WorkerName, &o.Status, &o.ServiceDesc, &o.TotalEstimated,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.WorkOrder{}, apperr.NotFound("Orden de trabajo no encontrada")
	}
	if err != nil {
		return domain.WorkOrder{}, err
	}

	if err := o.AdvanceStage(requestedStatus); err != nil {
		return domain.WorkOrder{}, err
	}

	if _, err := tx.Exec(ctx, `UPDATE workshop.work_orders SET status = $1 WHERE id = $2`, o.Status, o.ID); err != nil {
		return domain.WorkOrder{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return domain.WorkOrder{}, err
	}
	return o, nil
}

func (r *Repository) CreateWorker(ctx context.Context, dbName, idemKey string, in domain.CreateWorkerInput) (domain.Worker, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.Worker{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.Worker{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM workshop.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "tec:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.Worker
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.Worker{}, err
		}
	}

	code, err := sequences.NextSQL(ctx, tx, schemaName, "TEC", seqBase(dbName, demoBaseWorkerSeq, baseWorkerSeq))
	if err != nil {
		return domain.Worker{}, err
	}
	wk, err := domain.BuildWorker(code, in)
	if err != nil {
		return domain.Worker{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO workshop.workers (id, code, name, doc_number, specialty, commission_pct, phone, total_day_gross)
		VALUES ($1, $2, $3, $4, $5, $6, $7, 0)
	`, wk.ID, wk.Code, wk.Name, wk.DocNumber, wk.Specialty, wk.CommissionPct, wk.Phone); err != nil {
		return domain.Worker{}, err
	}

	if cleanKey != "" {
		raw, err := json.Marshal(wk)
		if err != nil {
			return domain.Worker{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO workshop.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "tec:"+cleanKey, string(raw)); err != nil {
			return domain.Worker{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.Worker{}, err
	}
	return wk, nil
}

func (r *Repository) SettleWorker(ctx context.Context, dbName, idemKey, workerID string) (domain.Settlement, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.Settlement{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.Settlement{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM workshop.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "liq:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.Settlement
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.Settlement{}, err
		}
	}

	var wk domain.Worker
	err = tx.QueryRow(ctx, `
		SELECT id, code, name, doc_number, specialty, commission_pct::float8, phone, total_day_gross::float8
		FROM workshop.workers
		WHERE id = $1 OR lower(code) = lower($1)
		FOR UPDATE
	`, workerID).Scan(&wk.ID, &wk.Code, &wk.Name, &wk.DocNumber, &wk.Specialty, &wk.CommissionPct, &wk.Phone, &wk.TotalDayGross)
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.Settlement{}, apperr.NotFound("Técnico especialista no encontrado")
	}
	if err != nil {
		return domain.Settlement{}, err
	}

	now := time.Now()
	liqCode, err := sequences.NextSQL(ctx, tx, schemaName, "LIQ", seqBase(dbName, demoBaseSettlementSeq, baseSettlementSeq))
	if err != nil {
		return domain.Settlement{}, err
	}
	settlement, err := wk.Settle(liqCode, now)
	if err != nil {
		return domain.Settlement{}, err
	}

	if _, err := tx.Exec(ctx, `UPDATE workshop.workers SET total_day_gross = 0 WHERE id = $1`, wk.ID); err != nil {
		return domain.Settlement{}, err
	}
	if _, err := tx.Exec(ctx, `
		INSERT INTO workshop.settlements (
			id, recorded_at, worker_id, worker_name, gross_labor, commission_pct, technician_payout, company_retention
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
	`, settlement.ID, now, settlement.WorkerID, settlement.WorkerName, settlement.GrossLabor, settlement.CommissionPct, settlement.TechnicianPayout, settlement.CompanyRetention); err != nil {
		return domain.Settlement{}, err
	}

	if cleanKey != "" {
		raw, err := json.Marshal(settlement)
		if err != nil {
			return domain.Settlement{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO workshop.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "liq:"+cleanKey, string(raw)); err != nil {
			return domain.Settlement{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.Settlement{}, err
	}
	return settlement, nil
}
