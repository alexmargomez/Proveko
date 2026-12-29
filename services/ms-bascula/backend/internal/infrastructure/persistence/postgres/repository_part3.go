package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"ms-bascula/internal/domain"
	"ms-bascula/internal/platform/apperr"
	"ms-bascula/internal/platform/sequences"
	"strings"
	"time"
)

func (r *Repository) CreateTicket(ctx context.Context, dbName, idemKey string, in domain.CreateScaleTicketInput) (domain.ScaleTicket, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.ScaleTicket{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.ScaleTicket{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM scale.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "bas:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.ScaleTicket
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.ScaleTicket{}, err
		}
	}

	var veh domain.HeavyVehicle
	err = tx.QueryRow(ctx, `
		SELECT id, code, plate, brand, axle_config, reference_tare_kg::float8
		FROM scale.heavy_vehicles
		WHERE id = $1 OR lower(code) = lower($1) OR plate = upper($1)
	`, in.VehicleID).Scan(&veh.ID, &veh.Code, &veh.Plate, &veh.Brand, &veh.AxleConfig, &veh.ReferenceTareKg)
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.ScaleTicket{}, apperr.NotFound("Tractocamión o vehículo pesado no encontrado")
	}
	if err != nil {
		return domain.ScaleTicket{}, err
	}

	var drv domain.Driver
	err = tx.QueryRow(ctx, `
		SELECT id, code, name, doc_number, license_category, phone
		FROM scale.drivers
		WHERE id = $1 OR lower(code) = lower($1)
	`, in.DriverID).Scan(&drv.ID, &drv.Code, &drv.Name, &drv.DocNumber, &drv.LicenseCategory, &drv.Phone)
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.ScaleTicket{}, apperr.NotFound("Conductor no encontrado")
	}
	if err != nil {
		return domain.ScaleTicket{}, err
	}

	var car domain.Carrier
	err = tx.QueryRow(ctx, `
		SELECT id, code, name, nit, city, phone
		FROM scale.carriers
		WHERE id = $1 OR lower(code) = lower($1)
	`, in.CarrierID).Scan(&car.ID, &car.Code, &car.Name, &car.Nit, &car.City, &car.Phone)
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.ScaleTicket{}, apperr.NotFound("Empresa transportadora no encontrada")
	}
	if err != nil {
		return domain.ScaleTicket{}, err
	}

	var rt domain.CargoRoute
	err = tx.QueryRow(ctx, `
		SELECT id, code, description, origin, destination
		FROM scale.cargo_routes
		WHERE id = $1 OR lower(code) = lower($1)
	`, in.CargoID).Scan(&rt.ID, &rt.Code, &rt.Description, &rt.Origin, &rt.Destination)
	if errors.Is(err, pgx.ErrNoRows) {
		return domain.ScaleTicket{}, apperr.NotFound("Tipo de carga o ruta no encontrado")
	}
	if err != nil {
		return domain.ScaleTicket{}, err
	}

	now := time.Now()
	code, err := sequences.NextSQL(ctx, tx, schemaName, "BAS", seqBase(dbName, demoBaseTicketSeq, baseTicketSeq))
	if err != nil {
		return domain.ScaleTicket{}, err
	}
	tk, err := domain.BuildScaleTicket(code, in, veh, drv, car, rt, now)
	if err != nil {
		return domain.ScaleTicket{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO scale.scale_tickets (
			id, recorded_at, vehicle_id, plate, driver_id, driver_name,
			carrier_id, carrier_name, cargo_id, cargo_desc,
			gross_kg, tare_kg, net_kg, status
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
	`, tk.ID, now, tk.VehicleID, tk.Plate, tk.DriverID, tk.DriverName, tk.CarrierID, tk.CarrierName, tk.CargoID, tk.CargoDesc, tk.GrossKg, tk.TareKg, tk.NetKg, tk.Status); err != nil {
		return domain.ScaleTicket{}, err
	}

	if cleanKey != "" {
		raw, err := json.Marshal(tk)
		if err != nil {
			return domain.ScaleTicket{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO scale.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "bas:"+cleanKey, string(raw)); err != nil {
			return domain.ScaleTicket{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.ScaleTicket{}, err
	}
	return tk, nil
}
