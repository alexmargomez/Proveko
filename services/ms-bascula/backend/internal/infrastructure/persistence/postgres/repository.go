package postgres

import (
	"context"
	"github.com/jackc/pgx/v5/pgxpool"
	"ms-bascula/internal/domain"
	"ms-bascula/internal/platform/authguard"
	"ms-bascula/internal/platform/dbpool"
	"ms-bascula/internal/platform/sequences"
	"ms-bascula/migrations"
	"strings"
	"sync"
	"time"
)

const (
	schemaName         = "scale"
	serviceKey         = "ms-bascula"
	demoDBName         = "db_demo_empresa"
	demoBaseTicketSeq  = 1005
	demoBaseVehicleSeq = 302
	demoBaseDriverSeq  = 202
	demoBaseCarrierSeq = 402
	demoBaseRouteSeq   = 105
	baseTicketSeq      = 1000
	baseVehicleSeq     = 300
	baseDriverSeq      = 200
	baseCarrierSeq     = 400
	baseRouteSeq       = 100
)

func isDemo(dbName string) bool {
	return strings.TrimSpace(dbName) == demoDBName
}

func seqBase(dbName string, demoBase, cleanBase int) int {
	if isDemo(dbName) {
		return demoBase
	}
	return cleanBase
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
		SELECT EXISTS(SELECT 1 FROM scale.heavy_vehicles)
		    OR EXISTS(SELECT 1 FROM scale.drivers)
		    OR EXISTS(SELECT 1 FROM scale.carriers)
		    OR EXISTS(SELECT 1 FROM scale.cargo_routes)
	`).Scan(&hasAny); err != nil {
		return nil, err
	}

	if !hasAny && isDemo(dbName) {
		now := time.Now()
		if _, err := tx.Exec(ctx, `
			INSERT INTO scale.heavy_vehicles (id, code, plate, brand, axle_config, reference_tare_kg)
			VALUES
				('cam-301', 'CAM-301', 'TRK941', 'Kenworth T800 Cummins ISX', 'C3S3 Tractocamión 6 Ejes', 16200),
				('cam-302', 'CAM-302', 'WLP628', 'International ProStar Euro V', 'C3S2 Dobletroque', 14800)
			ON CONFLICT (id) DO NOTHING
		`); err != nil {
			return nil, err
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO scale.drivers (id, code, name, doc_number, license_category, phone)
			VALUES
				('cond-201', 'COND-201', 'Hernando Quintero', '79.482.110', 'C3', '3114902218'),
				('cond-202', 'COND-202', 'Wilson Valderrama', '80.192.445', 'C3', '3168204190')
			ON CONFLICT (id) DO NOTHING
		`); err != nil {
			return nil, err
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO scale.carriers (id, code, name, nit, city, phone)
			VALUES
				('trn-401', 'TRN-401', 'Transportes Interoceánicos S.A.S.', '900.512.330-4', 'Buenaventura', '6022418800'),
				('trn-402', 'TRN-402', 'Logística de Carga Nacional S.A.', '890.904.118-2', 'Medellín', '6043229100')
			ON CONFLICT (id) DO NOTHING
		`); err != nil {
			return nil, err
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO scale.cargo_routes (id, code, description, origin, destination)
			VALUES
				('car-104', 'CAR-104', 'Granel Agrícola — Maíz Amarillo Importado', 'Puerto Buenaventura', 'Planta Mosquera'),
				('car-105', 'CAR-105', 'Clinker y Agregados Industriales', 'Planta Nobsa', 'Zona Franca Bogotá')
			ON CONFLICT (id) DO NOTHING
		`); err != nil {
			return nil, err
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO scale.scale_tickets (
				id, recorded_at, vehicle_id, plate, driver_id, driver_name,
				carrier_id, carrier_name, cargo_id, cargo_desc,
				gross_kg, tare_kg, net_kg, status
			)
			VALUES (
				'BAS-1005', $1, 'cam-301', 'TRK941', 'cond-201', 'Hernando Quintero',
				'trn-401', 'Transportes Interoceánicos S.A.S.', 'car-104',
				'Granel Agrícola — Maíz Amarillo Importado (Puerto Buenaventura -> Planta Mosquera)',
				51400, 16200, 35200, 'Pesaje Completado'
			)
			ON CONFLICT (id) DO NOTHING
		`, now.Add(-50*time.Minute)); err != nil {
			return nil, err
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

func (r *Repository) GetState(ctx context.Context, dbName string) (domain.ScaleState, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.ScaleState{}, err
	}

	nextTk, err := sequences.PeekSQL(ctx, pool, schemaName, "BAS", seqBase(dbName, demoBaseTicketSeq, baseTicketSeq))
	if err != nil {
		return domain.ScaleState{}, err
	}
	nextVeh, err := sequences.PeekSQL(ctx, pool, schemaName, "CAM", seqBase(dbName, demoBaseVehicleSeq, baseVehicleSeq))
	if err != nil {
		return domain.ScaleState{}, err
	}
	nextDrv, err := sequences.PeekSQL(ctx, pool, schemaName, "COND", seqBase(dbName, demoBaseDriverSeq, baseDriverSeq))
	if err != nil {
		return domain.ScaleState{}, err
	}
	nextCar, err := sequences.PeekSQL(ctx, pool, schemaName, "TRN", seqBase(dbName, demoBaseCarrierSeq, baseCarrierSeq))
	if err != nil {
		return domain.ScaleState{}, err
	}
	nextRt, err := sequences.PeekSQL(ctx, pool, schemaName, "CAR", seqBase(dbName, demoBaseRouteSeq, baseRouteSeq))
	if err != nil {
		return domain.ScaleState{}, err
	}

	vRows, err := pool.Query(ctx, `
		SELECT id, code, plate, brand, axle_config, reference_tare_kg::float8
		FROM scale.heavy_vehicles
		ORDER BY code ASC
	`)
	if err != nil {
		return domain.ScaleState{}, err
	}
	defer vRows.Close()

	vehicles := []domain.HeavyVehicle{}
	for vRows.Next() {
		var v domain.HeavyVehicle
		if err := vRows.Scan(&v.ID, &v.Code, &v.Plate, &v.Brand, &v.AxleConfig, &v.ReferenceTareKg); err != nil {
			return domain.ScaleState{}, err
		}
		vehicles = append(vehicles, v)
	}
	if err := vRows.Err(); err != nil {
		return domain.ScaleState{}, err
	}

	dRows, err := pool.Query(ctx, `
		SELECT id, code, name, doc_number, license_category, phone
		FROM scale.drivers
		ORDER BY code ASC
	`)
	if err != nil {
		return domain.ScaleState{}, err
	}
	defer dRows.Close()

	drivers := []domain.Driver{}
	for dRows.Next() {
		var d domain.Driver
		if err := dRows.Scan(&d.ID, &d.Code, &d.Name, &d.DocNumber, &d.LicenseCategory, &d.Phone); err != nil {
			return domain.ScaleState{}, err
		}
		drivers = append(drivers, d)
	}
	if err := dRows.Err(); err != nil {
		return domain.ScaleState{}, err
	}

	cRows, err := pool.Query(ctx, `
		SELECT id, code, name, nit, city, phone
		FROM scale.carriers
		ORDER BY code ASC
	`)
	if err != nil {
		return domain.ScaleState{}, err
	}
	defer cRows.Close()

	carriers := []domain.Carrier{}
	for cRows.Next() {
		var c domain.Carrier
		if err := cRows.Scan(&c.ID, &c.Code, &c.Name, &c.Nit, &c.City, &c.Phone); err != nil {
			return domain.ScaleState{}, err
		}
		carriers = append(carriers, c)
	}
	if err := cRows.Err(); err != nil {
		return domain.ScaleState{}, err
	}

	rRows, err := pool.Query(ctx, `
		SELECT id, code, description, origin, destination
		FROM scale.cargo_routes
		ORDER BY code ASC
	`)
	if err != nil {
		return domain.ScaleState{}, err
	}
	defer rRows.Close()

	routes := []domain.CargoRoute{}
	for rRows.Next() {
		var rt domain.CargoRoute
		if err := rRows.Scan(&rt.ID, &rt.Code, &rt.Description, &rt.Origin, &rt.Destination); err != nil {
			return domain.ScaleState{}, err
		}
		routes = append(routes, rt)
	}
	if err := rRows.Err(); err != nil {
		return domain.ScaleState{}, err
	}

	tRows, err := pool.Query(ctx, `
		SELECT id, to_char(recorded_at, 'YYYY-MM-DD HH24:MI'), vehicle_id, plate,
		       driver_id, driver_name, carrier_id, carrier_name, cargo_id, cargo_desc,
		       gross_kg::float8, tare_kg::float8, net_kg::float8, status
		FROM scale.scale_tickets
		ORDER BY recorded_at DESC, id DESC
	`)
	if err != nil {
		return domain.ScaleState{}, err
	}
	defer tRows.Close()

	tickets := []domain.ScaleTicket{}
	for tRows.Next() {
		var tk domain.ScaleTicket
		if err := tRows.Scan(
			&tk.ID, &tk.Date, &tk.VehicleID, &tk.Plate,
			&tk.DriverID, &tk.DriverName, &tk.CarrierID, &tk.CarrierName, &tk.CargoID, &tk.CargoDesc,
			&tk.GrossKg, &tk.TareKg, &tk.NetKg, &tk.Status,
		); err != nil {
			return domain.ScaleState{}, err
		}
		tickets = append(tickets, tk)
	}
	if err := tRows.Err(); err != nil {
		return domain.ScaleState{}, err
	}

	return domain.ScaleState{
		NextTicketCode:  nextTk,
		NextVehicleCode: nextVeh,
		NextDriverCode:  nextDrv,
		NextCarrierCode: nextCar,
		NextRouteCode:   nextRt,
		Tickets:         tickets,
		Vehicles:        vehicles,
		Drivers:         drivers,
		Carriers:        carriers,
		Routes:          routes,
	}, nil
}
