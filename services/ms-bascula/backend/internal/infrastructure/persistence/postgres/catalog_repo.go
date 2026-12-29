package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"ms-bascula/internal/domain"
	"ms-bascula/internal/platform/apperr"
	"ms-bascula/internal/platform/sequences"
	"strings"
)

func (r *Repository) CreateVehicle(ctx context.Context, dbName, idemKey string, in domain.CreateHeavyVehicleInput) (domain.HeavyVehicle, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.HeavyVehicle{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.HeavyVehicle{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM scale.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "cam:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.HeavyVehicle
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.HeavyVehicle{}, err
		}
	}

	normPlate := domain.NormalizeHeavyPlate(in.Plate)
	var exists bool
	if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM scale.heavy_vehicles WHERE plate = $1)`, normPlate).Scan(&exists); err != nil {
		return domain.HeavyVehicle{}, err
	}
	if exists {
		return domain.HeavyVehicle{}, apperr.Conflict("Ya existe un tractocamión registrado con la placa " + normPlate)
	}

	code, err := sequences.NextSQL(ctx, tx, schemaName, "CAM", seqBase(dbName, demoBaseVehicleSeq, baseVehicleSeq))
	if err != nil {
		return domain.HeavyVehicle{}, err
	}
	veh, err := domain.BuildHeavyVehicle(code, in)
	if err != nil {
		return domain.HeavyVehicle{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO scale.heavy_vehicles (id, code, plate, brand, axle_config, reference_tare_kg)
		VALUES ($1, $2, $3, $4, $5, $6)
	`, veh.ID, veh.Code, veh.Plate, veh.Brand, veh.AxleConfig, veh.ReferenceTareKg); err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return domain.HeavyVehicle{}, apperr.Conflict("Ya existe un tractocamión registrado con la placa " + veh.Plate)
		}
		return domain.HeavyVehicle{}, err
	}

	if cleanKey != "" {
		raw, err := json.Marshal(veh)
		if err != nil {
			return domain.HeavyVehicle{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO scale.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "cam:"+cleanKey, string(raw)); err != nil {
			return domain.HeavyVehicle{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.HeavyVehicle{}, err
	}
	return veh, nil
}

func (r *Repository) CreateDriver(ctx context.Context, dbName, idemKey string, in domain.CreateDriverInput) (domain.Driver, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.Driver{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.Driver{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM scale.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "cond:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.Driver
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.Driver{}, err
		}
	}

	code, err := sequences.NextSQL(ctx, tx, schemaName, "COND", seqBase(dbName, demoBaseDriverSeq, baseDriverSeq))
	if err != nil {
		return domain.Driver{}, err
	}
	drv, err := domain.BuildDriver(code, in)
	if err != nil {
		return domain.Driver{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO scale.drivers (id, code, name, doc_number, license_category, phone)
		VALUES ($1, $2, $3, $4, $5, $6)
	`, drv.ID, drv.Code, drv.Name, drv.DocNumber, drv.LicenseCategory, drv.Phone); err != nil {
		return domain.Driver{}, err
	}

	if cleanKey != "" {
		raw, err := json.Marshal(drv)
		if err != nil {
			return domain.Driver{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO scale.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "cond:"+cleanKey, string(raw)); err != nil {
			return domain.Driver{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.Driver{}, err
	}
	return drv, nil
}

func (r *Repository) CreateCarrier(ctx context.Context, dbName, idemKey string, in domain.CreateCarrierInput) (domain.Carrier, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.Carrier{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.Carrier{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM scale.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "trn:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.Carrier
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.Carrier{}, err
		}
	}

	code, err := sequences.NextSQL(ctx, tx, schemaName, "TRN", seqBase(dbName, demoBaseCarrierSeq, baseCarrierSeq))
	if err != nil {
		return domain.Carrier{}, err
	}
	car, err := domain.BuildCarrier(code, in)
	if err != nil {
		return domain.Carrier{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO scale.carriers (id, code, name, nit, city, phone)
		VALUES ($1, $2, $3, $4, $5, $6)
	`, car.ID, car.Code, car.Name, car.Nit, car.City, car.Phone); err != nil {
		return domain.Carrier{}, err
	}

	if cleanKey != "" {
		raw, err := json.Marshal(car)
		if err != nil {
			return domain.Carrier{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO scale.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "trn:"+cleanKey, string(raw)); err != nil {
			return domain.Carrier{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.Carrier{}, err
	}
	return car, nil
}

func (r *Repository) CreateRoute(ctx context.Context, dbName, idemKey string, in domain.CreateCargoRouteInput) (domain.CargoRoute, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.CargoRoute{}, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return domain.CargoRoute{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `SELECT response_json::text FROM scale.idempotency_keys WHERE idem_key = $1 FOR UPDATE`, "car:"+cleanKey).Scan(&raw)
		if err == nil {
			var cached domain.CargoRoute
			if jsonErr := json.Unmarshal(raw, &cached); jsonErr == nil {
				return cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return domain.CargoRoute{}, err
		}
	}

	code, err := sequences.NextSQL(ctx, tx, schemaName, "CAR", seqBase(dbName, demoBaseRouteSeq, baseRouteSeq))
	if err != nil {
		return domain.CargoRoute{}, err
	}
	rt, err := domain.BuildCargoRoute(code, in)
	if err != nil {
		return domain.CargoRoute{}, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO scale.cargo_routes (id, code, description, origin, destination)
		VALUES ($1, $2, $3, $4, $5)
	`, rt.ID, rt.Code, rt.Description, rt.Origin, rt.Destination); err != nil {
		return domain.CargoRoute{}, err
	}

	if cleanKey != "" {
		raw, err := json.Marshal(rt)
		if err != nil {
			return domain.CargoRoute{}, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO scale.idempotency_keys (idem_key, response_json) VALUES ($1, $2::jsonb)
			ON CONFLICT (idem_key) DO NOTHING
		`, "car:"+cleanKey, string(raw)); err != nil {
			return domain.CargoRoute{}, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return domain.CargoRoute{}, err
	}
	return rt, nil
}
