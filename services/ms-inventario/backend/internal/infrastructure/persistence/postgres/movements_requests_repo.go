package postgres

import (
	"context"
	"errors"
	"github.com/jackc/pgx/v5"
	"ms-inventario/internal/domain"
	"ms-inventario/internal/platform/apperr"
	"ms-inventario/internal/platform/money"
	"ms-inventario/internal/platform/sequences"
	"sort"
	"strings"
)

func (r *Repository) CreateWarehouse(ctx context.Context, dbName, idemKey string, in domain.CreateWarehouseInput) (*domain.Warehouse, error) {
	pool, err := r.poolFor(ctx, dbName)
	if err != nil {
		return nil, err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if cached, ok, err := checkIdemTx[*domain.Warehouse](ctx, tx, "wh:"+idemKey); err != nil {
		return nil, err
	} else if ok && cached != nil {
		return cached, nil
	}

	code, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.WarehouseSeqPrefix, domain.WarehouseSeqStart)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	wh, err := domain.NewWarehouse(money.NewID("wh"), code, in)
	if err != nil {
		return nil, err
	}
	if _, err := tx.Exec(ctx, `INSERT INTO inventory.warehouses (id, code, name, location, manager) VALUES ($1,$2,$3,$4,$5)`,
		wh.ID, wh.Code, wh.Name, wh.Location, wh.Manager); err != nil {
		return nil, apperr.Internal(err.Error())
	}
	if err := saveIdemTx(ctx, tx, "wh:"+idemKey, wh); err != nil {
		return nil, err
	}
	if err := tx.Commit(ctx); err != nil {
		return nil, apperr.Internal(err.Error())
	}
	return wh, nil
}

func (r *Repository) CreateSupplyRequest(ctx context.Context, dbName, idemKey string, in domain.CreateSupplyRequestInput, _ string) (*domain.SupplyRequest, error) {
	pool, err := r.poolFor(ctx, dbName)
	if err != nil {
		return nil, err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if cached, ok, err := checkIdemTx[*domain.SupplyRequest](ctx, tx, "req:"+idemKey); err != nil {
		return nil, err
	} else if ok && cached != nil {
		return cached, nil
	}

	var resolvedName string
	if strings.TrimSpace(in.ProductID) != "" {
		_ = tx.QueryRow(ctx, `SELECT name FROM inventory.products WHERE id = $1`, strings.TrimSpace(in.ProductID)).Scan(&resolvedName)
	}
	code, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.RequestSeqPrefix, domain.RequestSeqStart)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	req, err := domain.NewSupplyRequest(money.NewID("req"), code, nowDateStr(), in, resolvedName)
	if err != nil {
		return nil, err
	}
	if _, err := tx.Exec(ctx, `INSERT INTO inventory.supply_requests (id, code, req_date, area, product_id, product_name, qty, status, notes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
		req.ID, req.Code, req.Date, req.Area, req.ProductID, req.ProductName, req.Qty, req.Status, req.Notes); err != nil {
		return nil, apperr.Internal(err.Error())
	}
	if err := saveIdemTx(ctx, tx, "req:"+idemKey, req); err != nil {
		return nil, err
	}
	if err := tx.Commit(ctx); err != nil {
		return nil, apperr.Internal(err.Error())
	}
	return req, nil
}

func (r *Repository) QuoteProducts(ctx context.Context, dbName string, productIDs []string) ([]domain.ProductQuote, error) {
	pool, err := r.poolFor(ctx, dbName)
	if err != nil {
		return nil, err
	}
	quotes := make([]domain.ProductQuote, 0, len(productIDs))
	for _, pid := range productIDs {
		var q domain.ProductQuote
		err := pool.QueryRow(ctx, `
			SELECT id, code, name, sale_price::FLOAT8, tax_pct::FLOAT8, stock::FLOAT8
			FROM inventory.products
			WHERE id = $1 OR UPPER(code) = UPPER($1)
			ORDER BY CASE WHEN id = $1 THEN 0 ELSE 1 END, stock DESC, created_at ASC
			LIMIT 1
		`, strings.TrimSpace(pid)).Scan(&q.ProductID, &q.Code, &q.Name, &q.SalePrice, &q.TaxPct, &q.AvailableStock)
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, apperr.NotFound("Producto no encontrado en inventario: " + pid)
		}
		if err != nil {
			return nil, apperr.Internal(err.Error())
		}
		quotes = append(quotes, q)
	}
	return quotes, nil
}

func sortedKeys(m map[string]float64) []string {
	keys := make([]string, 0, len(m))
	for k := range m {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	return keys
}

func (r *Repository) DeductStock(ctx context.Context, dbName, idemKey string, items []domain.StockDeltaItem, defaultActor string) (int, error) {
	normalized, required, err := domain.ValidateDeductItems(items)
	if err != nil {
		return 0, err
	}
	pool, err := r.poolFor(ctx, dbName)
	if err != nil {
		return 0, err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return 0, apperr.Internal(err.Error())
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if cnt, ok, err := checkIdemTx[int](ctx, tx, "deduct:"+idemKey); err != nil {
		return 0, err
	} else if ok {
		return cnt, nil
	}

	// Lock products in deterministic sorted order to prevent deadlocks under concurrent POS load
	locked := make(map[string]*domain.Product, len(required))
	for _, pid := range sortedKeys(required) {
		p, lockErr := lockProductTx(ctx, tx, pid)
		if lockErr != nil {
			return 0, lockErr
		}
		if money.RoundCents(p.Stock-required[pid]) < 0 {
			return 0, apperr.Conflict("Stock insuficiente para " + p.Name)
		}
		locked[pid] = p
		locked[p.ID] = p
	}

	now := nowDateStr()
	for _, it := range normalized {
		p := locked[it.ProductID]
		p.Stock = money.RoundCents(p.Stock - it.Quantity)
		if _, err := tx.Exec(ctx, `UPDATE inventory.products SET stock = $1 WHERE id = $2`, p.Stock, p.ID); err != nil {
			return 0, apperr.Internal(err.Error())
		}
		actor := it.Actor
		if actor == "" {
			actor = defaultActor
		}
		ref := it.ReferenceDoc
		if ref == "" {
			ref = "VENTA POS"
		}
		if err := insertKardexTx(ctx, tx, &domain.KardexMovement{
			Date:          now,
			Type:          domain.MovementSalidaVenta,
			ProductID:     p.ID,
			ProductCode:   p.Code,
			ProductName:   p.Name,
			WarehouseID:   p.WarehouseID,
			WarehouseName: p.WarehouseName,
			Qty:           it.Quantity,
			UnitCost:      p.CostPrice,
			BalanceAfter:  p.Stock,
			Reference:     ref,
			Actor:         actor,
		}); err != nil {
			return 0, err
		}
	}
	if err := saveIdemTx(ctx, tx, "deduct:"+idemKey, len(normalized)); err != nil {
		return 0, err
	}
	if err := tx.Commit(ctx); err != nil {
		return 0, apperr.Internal(err.Error())
	}
	return len(normalized), nil
}

func (r *Repository) RestockItems(ctx context.Context, dbName, idemKey string, items []domain.StockDeltaItem, defaultActor string) (int, error) {
	normalized, err := domain.ValidateRestockItems(items)
	if err != nil {
		return 0, err
	}
	pool, err := r.poolFor(ctx, dbName)
	if err != nil {
		return 0, err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return 0, apperr.Internal(err.Error())
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if cnt, ok, err := checkIdemTx[int](ctx, tx, "restock-batch:"+idemKey); err != nil {
		return 0, err
	} else if ok {
		return cnt, nil
	}

	unique := make(map[string]float64, len(normalized))
	for _, it := range normalized {
		unique[it.ProductID] = 1
	}
	locked := make(map[string]*domain.Product, len(unique))
	for _, pid := range sortedKeys(unique) {
		p, lockErr := lockProductTx(ctx, tx, pid)
		if lockErr != nil {
			return 0, lockErr
		}
		locked[pid] = p
		locked[p.ID] = p
	}

	now := nowDateStr()
	for _, it := range normalized {
		p := locked[it.ProductID]
		inQty, effCost, applyErr := domain.ApplyProductRestock(p, it.Quantity, it.UnitCost, "", "")
		if applyErr != nil {
			return 0, applyErr
		}
		if _, err := tx.Exec(ctx, `UPDATE inventory.products SET stock = $1, cost_price = $2 WHERE id = $3`, p.Stock, p.CostPrice, p.ID); err != nil {
			return 0, apperr.Internal(err.Error())
		}
		actor := it.Actor
		if actor == "" {
			actor = defaultActor
		}
		ref := it.ReferenceDoc
		if ref == "" {
			ref = "ENTRADA INVENTARIO"
		}
		if err := insertKardexTx(ctx, tx, &domain.KardexMovement{
			Date:          now,
			Type:          it.MovementType,
			ProductID:     p.ID,
			ProductCode:   p.Code,
			ProductName:   p.Name,
			WarehouseID:   p.WarehouseID,
			WarehouseName: p.WarehouseName,
			Qty:           inQty,
			UnitCost:      effCost,
			BalanceAfter:  p.Stock,
			Reference:     ref,
			Actor:         actor,
		}); err != nil {
			return 0, err
		}
	}
	if err := saveIdemTx(ctx, tx, "restock-batch:"+idemKey, len(normalized)); err != nil {
		return 0, err
	}
	if err := tx.Commit(ctx); err != nil {
		return 0, apperr.Internal(err.Error())
	}
	return len(normalized), nil
}
