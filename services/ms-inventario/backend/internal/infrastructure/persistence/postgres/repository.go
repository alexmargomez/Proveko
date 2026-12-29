package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"ms-inventario/internal/domain"
	"ms-inventario/internal/platform/apperr"
	"ms-inventario/internal/platform/authguard"
	"ms-inventario/internal/platform/dbpool"
	"ms-inventario/internal/platform/sequences"
	"ms-inventario/migrations"
	"strings"
	"sync"
	"time"
)

type Repository struct {
	dbMgr  *dbpool.Manager
	seedMu sync.RWMutex
	seeded map[string]bool
}

func NewRepository(dbMgr *dbpool.Manager) *Repository {
	return &Repository{
		dbMgr:  dbMgr,
		seeded: make(map[string]bool),
	}
}

func nowDateStr() string {
	return time.Now().Format("2006-01-02 15:04")
}

func (r *Repository) poolFor(ctx context.Context, dbName string) (*pgxpool.Pool, error) {
	pool, err := r.dbMgr.OpenServicePoolFS(ctx, authguard.ResolveDBName(ctx, dbName), "ms-inventario", migrations.FS)
	if err != nil {
		return nil, apperr.Internal("Error conectando al esquema de inventario: " + err.Error())
	}
	if err := r.ensureSeeded(ctx, dbName, pool); err != nil {
		return nil, err
	}
	return pool, nil
}

func (r *Repository) ensureSeeded(ctx context.Context, dbName string, pool *pgxpool.Pool) error {
	r.seedMu.RLock()
	already := r.seeded[dbName]
	r.seedMu.RUnlock()
	if already {
		return nil
	}

	var count int
	if err := pool.QueryRow(ctx, `SELECT COUNT(*) FROM inventory.warehouses`).Scan(&count); err == nil && count > 0 {
		r.seedMu.Lock()
		r.seeded[dbName] = true
		r.seedMu.Unlock()
		return nil
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return apperr.Internal("Error iniciando semilla de inventario: " + err.Error())
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(7103001)`); err != nil {
		return apperr.Internal(err.Error())
	}
	if err := tx.QueryRow(ctx, `SELECT COUNT(*) FROM inventory.warehouses`).Scan(&count); err != nil {
		return apperr.Internal(err.Error())
	}
	if count > 0 {
		if err := tx.Commit(ctx); err != nil {
			return apperr.Internal(err.Error())
		}
		r.seedMu.Lock()
		r.seeded[dbName] = true
		r.seedMu.Unlock()
		return nil
	}

	if strings.TrimSpace(dbName) != "db_demo_empresa" {
		wh1Code, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.WarehouseSeqPrefix, 0)
		if err != nil {
			return apperr.Internal(err.Error())
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO inventory.warehouses (id, code, name, location, manager)
			VALUES ('wh-principal', $1, 'Bodega Principal', 'Sede Principal', '')
			ON CONFLICT (id) DO NOTHING
		`, wh1Code); err != nil {
			return apperr.Internal(err.Error())
		}
		if err := tx.Commit(ctx); err != nil {
			return apperr.Internal(err.Error())
		}
		r.seedMu.Lock()
		r.seeded[dbName] = true
		r.seedMu.Unlock()
		return nil
	}

	wh1Code, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.WarehouseSeqPrefix, domain.WarehouseSeqStart)
	if err != nil {
		return apperr.Internal(err.Error())
	}
	wh2Code, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.WarehouseSeqPrefix, domain.WarehouseSeqStart)
	if err != nil {
		return apperr.Internal(err.Error())
	}
	p1Code, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.ProductSeqPrefix, domain.ProductSeqStart)
	if err != nil {
		return apperr.Internal(err.Error())
	}
	p2Code, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.ProductSeqPrefix, domain.ProductSeqStart)
	if err != nil {
		return apperr.Internal(err.Error())
	}

	_, err = tx.Exec(ctx, `
		INSERT INTO inventory.warehouses (id, code, name, location, manager) VALUES
		('wh-principal', $1, 'Bodega Central Principal', 'Sede Principal', 'Coordinación Logística'),
		('wh-auxiliar', $2, 'Bodega Punto de Venta', 'Mostrador Comercial', 'Jefatura de Sala')
	`, wh1Code, wh2Code)
	if err != nil {
		return apperr.Internal(err.Error())
	}

	_, err = tx.Exec(ctx, `
		INSERT INTO inventory.products (id, code, name, category, warehouse_id, warehouse_name, cost_price, sale_price, tax_pct, stock, min_stock, lot_code, expiry_date)
		VALUES
		('prd-seed-1', $1, 'Kit Mantenimiento Preventivo', 'Repuestos e Insumos', 'wh-principal', 'Bodega Central Principal', 42000, 68000, 19, 25, 5, 'LT-2026-A', '2028-12-31'),
		('prd-seed-2', $2, 'Lubricante Sintético Multigrado 1L', 'Lubricantes', 'wh-principal', 'Bodega Central Principal', 28000, 45000, 19, 40, 8, 'LT-2026-B', '2028-06-30')
	`, p1Code, p2Code)
	if err != nil {
		return apperr.Internal(err.Error())
	}

	k1, _ := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.KardexSeqPrefix, domain.KardexSeqStart)
	k2, _ := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.KardexSeqPrefix, domain.KardexSeqStart)
	now := nowDateStr()
	_, err = tx.Exec(ctx, `
		INSERT INTO inventory.kardex_movements (id, movement_date, movement_type, product_id, product_code, product_name, warehouse_id, warehouse_name, qty, unit_cost, balance_after, reference_doc, actor)
		VALUES
		($1, $3, $4, 'prd-seed-1', $5, 'Kit Mantenimiento Preventivo', 'wh-principal', 'Bodega Central Principal', 25, 42000, 25, 'APERTURA INVENTARIO', 'sistema'),
		($2, $3, $4, 'prd-seed-2', $6, 'Lubricante Sintético Multigrado 1L', 'wh-principal', 'Bodega Central Principal', 40, 28000, 40, 'APERTURA INVENTARIO', 'sistema')
	`, k1, k2, now, domain.MovementSaldoInicial, p1Code, p2Code)
	if err != nil {
		return apperr.Internal(err.Error())
	}

	if err := tx.Commit(ctx); err != nil {
		return apperr.Internal(err.Error())
	}
	r.seedMu.Lock()
	r.seeded[dbName] = true
	r.seedMu.Unlock()
	return nil
}

func checkIdemTx[T any](ctx context.Context, tx pgx.Tx, key string) (T, bool, error) {
	var zero T
	k := strings.TrimSpace(key)
	if k == "" || strings.HasSuffix(k, ":") {
		return zero, false, nil
	}
	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(hashtext($1))`, k); err != nil {
		return zero, false, apperr.Internal(err.Error())
	}
	var raw []byte
	err := tx.QueryRow(ctx, `SELECT payload::text FROM inventory.idempotency_keys WHERE idem_key = $1`, k).Scan(&raw)
	if errors.Is(err, pgx.ErrNoRows) {
		return zero, false, nil
	}
	if err != nil {
		return zero, false, apperr.Internal(err.Error())
	}
	var out T
	if err := json.Unmarshal(raw, &out); err != nil {
		return zero, false, apperr.Internal(err.Error())
	}
	return out, true, nil
}

func saveIdemTx(ctx context.Context, tx pgx.Tx, key string, val any) error {
	k := strings.TrimSpace(key)
	if k == "" || strings.HasSuffix(k, ":") {
		return nil
	}
	b, err := json.Marshal(val)
	if err != nil {
		return apperr.Internal(err.Error())
	}
	_, err = tx.Exec(ctx, `INSERT INTO inventory.idempotency_keys (idem_key, payload) VALUES ($1, $2::jsonb) ON CONFLICT (idem_key) DO NOTHING`, k, string(b))
	return err
}

func resolveWarehouseTx(ctx context.Context, tx pgx.Tx, id string) (*domain.Warehouse, error) {
	trimmed := strings.TrimSpace(id)
	var wh domain.Warehouse
	var err error
	if trimmed == "" {
		err = tx.QueryRow(ctx, `SELECT id, code, name, location, manager FROM inventory.warehouses ORDER BY created_at ASC, id ASC LIMIT 1`).
			Scan(&wh.ID, &wh.Code, &wh.Name, &wh.Location, &wh.Manager)
	} else {
		err = tx.QueryRow(ctx, `SELECT id, code, name, location, manager FROM inventory.warehouses WHERE id = $1 OR UPPER(code) = UPPER($1) LIMIT 1`, trimmed).
			Scan(&wh.ID, &wh.Code, &wh.Name, &wh.Location, &wh.Manager)
	}
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	return &wh, nil
}

func lockProductTx(ctx context.Context, tx pgx.Tx, id string) (*domain.Product, error) {
	var p domain.Product
	err := tx.QueryRow(ctx, `
		SELECT id, code, name, category, warehouse_id, warehouse_name, supplier_id, supplier_name,
		       cost_price::FLOAT8, sale_price::FLOAT8, tax_pct::FLOAT8, stock::FLOAT8, min_stock::FLOAT8, lot_code, expiry_date
		FROM inventory.products
		WHERE id = $1 OR UPPER(code) = UPPER($1)
		FOR UPDATE
	`, strings.TrimSpace(id)).Scan(
		&p.ID, &p.Code, &p.Name, &p.Category, &p.WarehouseID, &p.WarehouseName, &p.SupplierID, &p.SupplierName,
		&p.CostPrice, &p.SalePrice, &p.TaxPct, &p.Stock, &p.MinStock, &p.LotCode, &p.ExpiryDate,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, apperr.NotFound("Producto no encontrado")
	}
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	return &p, nil
}

func insertKardexTx(ctx context.Context, tx pgx.Tx, m *domain.KardexMovement) error {
	id, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.KardexSeqPrefix, domain.KardexSeqStart)
	if err != nil {
		return apperr.Internal(err.Error())
	}
	m.ID = id
	_, err = tx.Exec(ctx, `
		INSERT INTO inventory.kardex_movements
		(id, movement_date, movement_type, product_id, product_code, product_name, warehouse_id, warehouse_name, qty, unit_cost, balance_after, reference_doc, actor)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
	`, m.ID, m.Date, m.Type, m.ProductID, m.ProductCode, m.ProductName, m.WarehouseID, m.WarehouseName, m.Qty, m.UnitCost, m.BalanceAfter, m.Reference, m.Actor)
	if err != nil {
		return apperr.Internal(err.Error())
	}
	return nil
}

func (r *Repository) GetAll(ctx context.Context, dbName string) (*domain.InventoryState, error) {
	pool, err := r.poolFor(ctx, dbName)
	if err != nil {
		return nil, err
	}

	nextProd, err := sequences.PeekSQL(ctx, pool, domain.SchemaName, domain.ProductSeqPrefix, domain.ProductSeqStart)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	nextWh, err := sequences.PeekSQL(ctx, pool, domain.SchemaName, domain.WarehouseSeqPrefix, domain.WarehouseSeqStart)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	nextReq, err := sequences.PeekSQL(ctx, pool, domain.SchemaName, domain.RequestSeqPrefix, domain.RequestSeqStart)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}

	whRows, err := pool.Query(ctx, `SELECT id, code, name, location, manager FROM inventory.warehouses ORDER BY created_at ASC, id ASC`)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	defer whRows.Close()
	warehouses := make([]*domain.Warehouse, 0)
	for whRows.Next() {
		var w domain.Warehouse
		if err := whRows.Scan(&w.ID, &w.Code, &w.Name, &w.Location, &w.Manager); err != nil {
			return nil, apperr.Internal(err.Error())
		}
		warehouses = append(warehouses, &w)
	}

	prodRows, err := pool.Query(ctx, `
		SELECT id, code, name, category, warehouse_id, warehouse_name, supplier_id, supplier_name,
		       cost_price::FLOAT8, sale_price::FLOAT8, tax_pct::FLOAT8, stock::FLOAT8, min_stock::FLOAT8, lot_code, expiry_date
		FROM inventory.products ORDER BY created_at DESC, id DESC`)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	defer prodRows.Close()
	products := make([]*domain.Product, 0)
	for prodRows.Next() {
		var p domain.Product
		if err := prodRows.Scan(
			&p.ID, &p.Code, &p.Name, &p.Category, &p.WarehouseID, &p.WarehouseName, &p.SupplierID, &p.SupplierName,
			&p.CostPrice, &p.SalePrice, &p.TaxPct, &p.Stock, &p.MinStock, &p.LotCode, &p.ExpiryDate,
		); err != nil {
			return nil, apperr.Internal(err.Error())
		}
		products = append(products, &p)
	}

	kdxRows, err := pool.Query(ctx, `
		SELECT id, movement_date, movement_type, product_id, product_code, product_name, warehouse_id, warehouse_name,
		       qty::FLOAT8, unit_cost::FLOAT8, balance_after::FLOAT8, reference_doc, actor
		FROM inventory.kardex_movements ORDER BY created_at DESC, id DESC LIMIT 250`)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	defer kdxRows.Close()
	kardex := make([]*domain.KardexMovement, 0)
	for kdxRows.Next() {
		var k domain.KardexMovement
		if err := kdxRows.Scan(&k.ID, &k.Date, &k.Type, &k.ProductID, &k.ProductCode, &k.ProductName, &k.WarehouseID, &k.WarehouseName, &k.Qty, &k.UnitCost, &k.BalanceAfter, &k.Reference, &k.Actor); err != nil {
			return nil, apperr.Internal(err.Error())
		}
		kardex = append(kardex, &k)
	}

	reqRows, err := pool.Query(ctx, `SELECT id, code, req_date, area, product_id, product_name, qty::FLOAT8, status, notes FROM inventory.supply_requests ORDER BY created_at DESC, code DESC`)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	defer reqRows.Close()
	requests := make([]*domain.SupplyRequest, 0)
	for reqRows.Next() {
		var sr domain.SupplyRequest
		if err := reqRows.Scan(&sr.ID, &sr.Code, &sr.Date, &sr.Area, &sr.ProductID, &sr.ProductName, &sr.Qty, &sr.Status, &sr.Notes); err != nil {
			return nil, apperr.Internal(err.Error())
		}
		requests = append(requests, &sr)
	}

	return &domain.InventoryState{
		NextProductCode:   nextProd,
		NextWarehouseCode: nextWh,
		NextRequestCode:   nextReq,
		Products:          products,
		Warehouses:        warehouses,
		Kardex:            kardex,
		Requests:          requests,
	}, nil
}
