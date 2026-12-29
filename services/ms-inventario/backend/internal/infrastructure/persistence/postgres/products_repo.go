package postgres

import (
	"context"
	"errors"
	"github.com/jackc/pgx/v5"
	"ms-inventario/internal/domain"
	"ms-inventario/internal/platform/apperr"
	"ms-inventario/internal/platform/money"
	"ms-inventario/internal/platform/sequences"
	"strings"
)

func (r *Repository) CreateProduct(ctx context.Context, dbName, idemKey string, in domain.CreateProductInput, actor string) (*domain.Product, error) {
	pool, err := r.poolFor(ctx, dbName)
	if err != nil {
		return nil, err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if cached, ok, err := checkIdemTx[*domain.Product](ctx, tx, "prod:"+idemKey); err != nil {
		return nil, err
	} else if ok && cached != nil {
		return cached, nil
	}

	wh, err := resolveWarehouseTx(ctx, tx, in.WarehouseID)
	if err != nil {
		return nil, err
	}
	if wh == nil {
		return nil, apperr.Validation("Debe asociar el producto a una bodega válida")
	}

	code, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.ProductSeqPrefix, domain.ProductSeqStart)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	prod, err := domain.NewProduct(money.NewID("prd"), code, wh, in)
	if err != nil {
		return nil, err
	}
	_, err = tx.Exec(ctx, `
		INSERT INTO inventory.products
		(id, code, name, category, warehouse_id, warehouse_name, supplier_id, supplier_name, cost_price, sale_price, tax_pct, stock, min_stock, lot_code, expiry_date)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
	`, prod.ID, prod.Code, prod.Name, prod.Category, prod.WarehouseID, prod.WarehouseName, prod.SupplierID, prod.SupplierName, prod.CostPrice, prod.SalePrice, prod.TaxPct, prod.Stock, prod.MinStock, prod.LotCode, prod.ExpiryDate)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}

	if prod.Stock > 0 {
		if err := insertKardexTx(ctx, tx, &domain.KardexMovement{
			Date:          nowDateStr(),
			Type:          domain.MovementSaldoInicial,
			ProductID:     prod.ID,
			ProductCode:   prod.Code,
			ProductName:   prod.Name,
			WarehouseID:   wh.ID,
			WarehouseName: wh.Name,
			Qty:           prod.Stock,
			UnitCost:      prod.CostPrice,
			BalanceAfter:  prod.Stock,
			Reference:     "ALTA DE PRODUCTO",
			Actor:         actor,
		}); err != nil {
			return nil, err
		}
	}
	if err := saveIdemTx(ctx, tx, "prod:"+idemKey, prod); err != nil {
		return nil, err
	}
	if err := tx.Commit(ctx); err != nil {
		return nil, apperr.Internal(err.Error())
	}
	return prod, nil
}

func (r *Repository) DeleteProduct(ctx context.Context, dbName, productID string) error {
	pool, err := r.poolFor(ctx, dbName)
	if err != nil {
		return err
	}
	tag, err := pool.Exec(ctx, `DELETE FROM inventory.products WHERE id = $1`, strings.TrimSpace(productID))
	if err != nil {
		return apperr.Internal(err.Error())
	}
	if tag.RowsAffected() == 0 {
		return apperr.NotFound("Producto no encontrado")
	}
	return nil
}

func (r *Repository) AdjustProductDelta(ctx context.Context, dbName, idemKey, productID string, in domain.AdjustDeltaInput, actor string) (*domain.Product, error) {
	pool, err := r.poolFor(ctx, dbName)
	if err != nil {
		return nil, err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if cached, ok, err := checkIdemTx[*domain.Product](ctx, tx, "delta:"+idemKey); err != nil {
		return nil, err
	} else if ok && cached != nil {
		return cached, nil
	}

	prod, err := lockProductTx(ctx, tx, productID)
	if err != nil {
		return nil, err
	}
	movType, cleanDelta, err := domain.ApplyProductDelta(prod, in.Delta)
	if err != nil {
		return nil, err
	}
	if _, err := tx.Exec(ctx, `UPDATE inventory.products SET stock = $1 WHERE id = $2`, prod.Stock, prod.ID); err != nil {
		return nil, apperr.Internal(err.Error())
	}
	qty := cleanDelta
	if qty < 0 {
		qty = -qty
	}
	ref := strings.TrimSpace(in.Reference)
	if ref == "" {
		ref = "AJUSTE MANUAL"
	}
	if err := insertKardexTx(ctx, tx, &domain.KardexMovement{
		Date:          nowDateStr(),
		Type:          movType,
		ProductID:     prod.ID,
		ProductCode:   prod.Code,
		ProductName:   prod.Name,
		WarehouseID:   prod.WarehouseID,
		WarehouseName: prod.WarehouseName,
		Qty:           qty,
		UnitCost:      prod.CostPrice,
		BalanceAfter:  prod.Stock,
		Reference:     ref,
		Actor:         actor,
	}); err != nil {
		return nil, err
	}
	if err := saveIdemTx(ctx, tx, "delta:"+idemKey, prod); err != nil {
		return nil, err
	}
	if err := tx.Commit(ctx); err != nil {
		return nil, apperr.Internal(err.Error())
	}
	return prod, nil
}

func (r *Repository) RestockProduct(ctx context.Context, dbName, idemKey, productID string, in domain.RestockProductInput, actor string) (*domain.Product, error) {
	pool, err := r.poolFor(ctx, dbName)
	if err != nil {
		return nil, err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if cached, ok, err := checkIdemTx[*domain.Product](ctx, tx, "restock-one:"+idemKey); err != nil {
		return nil, err
	} else if ok && cached != nil {
		return cached, nil
	}

	prod, err := lockProductTx(ctx, tx, productID)
	if err != nil {
		return nil, err
	}
	inQty, effCost, err := domain.ApplyProductRestock(prod, in.EffectiveQty(), in.UnitCost, in.LotCode, in.ExpiryDate)
	if err != nil {
		return nil, err
	}
	if _, err := tx.Exec(ctx, `UPDATE inventory.products SET stock = $1, cost_price = $2, lot_code = $3, expiry_date = $4 WHERE id = $5`,
		prod.Stock, prod.CostPrice, prod.LotCode, prod.ExpiryDate, prod.ID); err != nil {
		return nil, apperr.Internal(err.Error())
	}
	ref := strings.TrimSpace(in.Reference)
	if ref == "" {
		ref = "SURTIDO DIRECTO"
	}
	if err := insertKardexTx(ctx, tx, &domain.KardexMovement{
		Date:          nowDateStr(),
		Type:          domain.NormalizeRestockMovementType(in.MovementType),
		ProductID:     prod.ID,
		ProductCode:   prod.Code,
		ProductName:   prod.Name,
		WarehouseID:   prod.WarehouseID,
		WarehouseName: prod.WarehouseName,
		Qty:           inQty,
		UnitCost:      effCost,
		BalanceAfter:  prod.Stock,
		Reference:     ref,
		Actor:         actor,
	}); err != nil {
		return nil, err
	}
	if err := saveIdemTx(ctx, tx, "restock-one:"+idemKey, prod); err != nil {
		return nil, err
	}
	if err := tx.Commit(ctx); err != nil {
		return nil, apperr.Internal(err.Error())
	}
	return prod, nil
}

func (r *Repository) TransferProduct(ctx context.Context, dbName, idemKey, productID string, in domain.TransferProductInput, actor string) (*domain.Product, error) {
	pool, err := r.poolFor(ctx, dbName)
	if err != nil {
		return nil, err
	}
	tx, err := pool.Begin(ctx)
	if err != nil {
		return nil, apperr.Internal(err.Error())
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if cached, ok, err := checkIdemTx[*domain.Product](ctx, tx, "transfer:"+idemKey); err != nil {
		return nil, err
	} else if ok && cached != nil {
		return cached, nil
	}

	prod, err := lockProductTx(ctx, tx, productID)
	if err != nil {
		return nil, err
	}
	targetWh, err := resolveWarehouseTx(ctx, tx, in.EffectiveTargetWarehouseID())
	if err != nil {
		return nil, err
	}
	qty, err := domain.ValidateTransferRequest(prod, targetWh, in.EffectiveQty())
	if err != nil {
		return nil, err
	}
	originID := prod.WarehouseID
	originName := prod.WarehouseName
	note := in.EffectiveNote()
	if note == "" {
		note = originName + " -> " + targetWh.Name
	}

	if money.RoundCents(prod.Stock-qty) == 0 {
		prod.WarehouseID = targetWh.ID
		prod.WarehouseName = targetWh.Name
		if _, err := tx.Exec(ctx, `UPDATE inventory.products SET warehouse_id = $1, warehouse_name = $2 WHERE id = $3`, prod.WarehouseID, prod.WarehouseName, prod.ID); err != nil {
			return nil, apperr.Internal(err.Error())
		}
		if err := insertKardexTx(ctx, tx, &domain.KardexMovement{
			Date:          nowDateStr(),
			Type:          domain.MovementTrasladoBodega,
			ProductID:     prod.ID,
			ProductCode:   prod.Code,
			ProductName:   prod.Name,
			WarehouseID:   targetWh.ID,
			WarehouseName: targetWh.Name,
			Qty:           qty,
			UnitCost:      prod.CostPrice,
			BalanceAfter:  prod.Stock,
			Reference:     note,
			Actor:         actor,
		}); err != nil {
			return nil, err
		}
	} else {
		prod.Stock = money.RoundCents(prod.Stock - qty)
		if _, err := tx.Exec(ctx, `UPDATE inventory.products SET stock = $1 WHERE id = $2`, prod.Stock, prod.ID); err != nil {
			return nil, apperr.Internal(err.Error())
		}
		now := nowDateStr()
		if err := insertKardexTx(ctx, tx, &domain.KardexMovement{
			Date:          now,
			Type:          domain.MovementTrasladoBodega,
			ProductID:     prod.ID,
			ProductCode:   prod.Code,
			ProductName:   prod.Name,
			WarehouseID:   originID,
			WarehouseName: originName,
			Qty:           qty,
			UnitCost:      prod.CostPrice,
			BalanceAfter:  prod.Stock,
			Reference:     note,
			Actor:         actor,
		}); err != nil {
			return nil, err
		}

		var destID string
		var destStock float64
		destErr := tx.QueryRow(ctx, `
			SELECT id, stock::FLOAT8 FROM inventory.products
			WHERE UPPER(code) = UPPER($1) AND warehouse_id = $2
			FOR UPDATE
		`, prod.Code, targetWh.ID).Scan(&destID, &destStock)
		if errors.Is(destErr, pgx.ErrNoRows) {
			destID = money.NewID("prd")
			destStock = qty
			if _, err := tx.Exec(ctx, `
				INSERT INTO inventory.products
				(id, code, name, category, warehouse_id, warehouse_name, supplier_id, supplier_name, cost_price, sale_price, tax_pct, stock, min_stock, lot_code, expiry_date)
				VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
			`, destID, prod.Code, prod.Name, prod.Category, targetWh.ID, targetWh.Name, prod.SupplierID, prod.SupplierName, prod.CostPrice, prod.SalePrice, prod.TaxPct, destStock, prod.MinStock, prod.LotCode, prod.ExpiryDate); err != nil {
				return nil, apperr.Internal(err.Error())
			}
		} else if destErr != nil {
			return nil, apperr.Internal(destErr.Error())
		} else {
			destStock = money.RoundCents(destStock + qty)
			if _, err := tx.Exec(ctx, `UPDATE inventory.products SET stock = $1 WHERE id = $2`, destStock, destID); err != nil {
				return nil, apperr.Internal(err.Error())
			}
		}

		if err := insertKardexTx(ctx, tx, &domain.KardexMovement{
			Date:          now,
			Type:          domain.MovementTrasladoBodega,
			ProductID:     destID,
			ProductCode:   prod.Code,
			ProductName:   prod.Name,
			WarehouseID:   targetWh.ID,
			WarehouseName: targetWh.Name,
			Qty:           qty,
			UnitCost:      prod.CostPrice,
			BalanceAfter:  destStock,
			Reference:     note,
			Actor:         actor,
		}); err != nil {
			return nil, err
		}
	}

	if err := saveIdemTx(ctx, tx, "transfer:"+idemKey, prod); err != nil {
		return nil, err
	}
	if err := tx.Commit(ctx); err != nil {
		return nil, apperr.Internal(err.Error())
	}
	return prod, nil
}
