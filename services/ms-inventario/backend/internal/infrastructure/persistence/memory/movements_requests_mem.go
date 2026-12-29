package memory

import (
	"context"
	"ms-inventario/internal/domain"
	"ms-inventario/internal/platform/authguard"
	"ms-inventario/internal/platform/apperr"
	"ms-inventario/internal/platform/money"
	"strings"
)

func (r *Repository) RestockProduct(ctx context.Context, dbName, idemKey, productID string, in domain.RestockProductInput, actor string) (*domain.Product, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	if cached, ok := loadIdem[*domain.Product](st, "restock-one:"+idemKey); ok && cached != nil {
		return cached.Clone(), nil
	}
	prod, _ := findProduct(st, productID)
	inQty, effCost, err := domain.ApplyProductRestock(prod, in.EffectiveQty(), in.UnitCost, in.LotCode, in.ExpiryDate)
	if err != nil {
		return nil, err
	}
	ref := strings.TrimSpace(in.Reference)
	if ref == "" {
		ref = "SURTIDO DIRECTO"
	}
	prependKardex(st, &domain.KardexMovement{
		ID:            r.seq.Next(dbName, domain.KardexSeqPrefix, domain.KardexSeqStart),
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
	})
	saveIdem(st, "restock-one:"+idemKey, prod)
	return prod.Clone(), nil
}

func (r *Repository) TransferProduct(ctx context.Context, dbName, idemKey, productID string, in domain.TransferProductInput, actor string) (*domain.Product, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	if cached, ok := loadIdem[*domain.Product](st, "transfer:"+idemKey); ok && cached != nil {
		return cached.Clone(), nil
	}
	prod, _ := findProduct(st, productID)
	targetWh := findWarehouse(st, in.EffectiveTargetWarehouseID())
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
		prependKardex(st, &domain.KardexMovement{
			ID:            r.seq.Next(dbName, domain.KardexSeqPrefix, domain.KardexSeqStart),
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
		})
	} else {
		prod.Stock = money.RoundCents(prod.Stock - qty)
		now := nowDateStr()
		prependKardex(st, &domain.KardexMovement{
			ID:            r.seq.Next(dbName, domain.KardexSeqPrefix, domain.KardexSeqStart),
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
		})

		var destProd *domain.Product
		for _, p := range st.products {
			if strings.EqualFold(p.Code, prod.Code) && p.WarehouseID == targetWh.ID {
				destProd = p
				break
			}
		}
		if destProd != nil {
			destProd.Stock = money.RoundCents(destProd.Stock + qty)
		} else {
			destProd = prod.Clone()
			destProd.ID = money.NewID("prd")
			destProd.WarehouseID = targetWh.ID
			destProd.WarehouseName = targetWh.Name
			destProd.Stock = qty
			st.products = append([]*domain.Product{destProd}, st.products...)
		}
		prependKardex(st, &domain.KardexMovement{
			ID:            r.seq.Next(dbName, domain.KardexSeqPrefix, domain.KardexSeqStart),
			Date:          now,
			Type:          domain.MovementTrasladoBodega,
			ProductID:     destProd.ID,
			ProductCode:   prod.Code,
			ProductName:   prod.Name,
			WarehouseID:   targetWh.ID,
			WarehouseName: targetWh.Name,
			Qty:           qty,
			UnitCost:      prod.CostPrice,
			BalanceAfter:  destProd.Stock,
			Reference:     note,
			Actor:         actor,
		})
	}

	saveIdem(st, "transfer:"+idemKey, prod)
	return prod.Clone(), nil
}

func (r *Repository) CreateWarehouse(ctx context.Context, dbName, idemKey string, in domain.CreateWarehouseInput) (*domain.Warehouse, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	if cached, ok := loadIdem[*domain.Warehouse](st, "wh:"+idemKey); ok && cached != nil {
		return cached.Clone(), nil
	}
	code := r.seq.Next(dbName, domain.WarehouseSeqPrefix, domain.WarehouseSeqStart)
	wh, err := domain.NewWarehouse(money.NewID("wh"), code, in)
	if err != nil {
		return nil, err
	}
	st.warehouses = append(st.warehouses, wh)
	saveIdem(st, "wh:"+idemKey, wh)
	return wh.Clone(), nil
}

func (r *Repository) CreateSupplyRequest(ctx context.Context, dbName, idemKey string, in domain.CreateSupplyRequestInput, _ string) (*domain.SupplyRequest, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	if cached, ok := loadIdem[*domain.SupplyRequest](st, "req:"+idemKey); ok && cached != nil {
		return cached.Clone(), nil
	}
	resolvedName := ""
	if p, _ := findProduct(st, in.ProductID); p != nil {
		resolvedName = p.Name
	}
	code := r.seq.Next(dbName, domain.RequestSeqPrefix, domain.RequestSeqStart)
	req, err := domain.NewSupplyRequest(money.NewID("req"), code, nowDateStr(), in, resolvedName)
	if err != nil {
		return nil, err
	}
	st.requests = append([]*domain.SupplyRequest{req}, st.requests...)
	saveIdem(st, "req:"+idemKey, req)
	return req.Clone(), nil
}

func (r *Repository) QuoteProducts(ctx context.Context, dbName string, productIDs []string) ([]domain.ProductQuote, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	quotes := make([]domain.ProductQuote, 0, len(productIDs))
	for _, pid := range productIDs {
		p, _ := findProduct(st, pid)
		if p == nil {
			return nil, apperr.NotFound("Producto no encontrado en inventario: " + pid)
		}
		quotes = append(quotes, domain.ProductQuote{
			ProductID:      p.ID,
			Code:           p.Code,
			Name:           p.Name,
			SalePrice:      p.SalePrice,
			TaxPct:         p.TaxPct,
			AvailableStock: p.Stock,
		})
	}
	return quotes, nil
}

func (r *Repository) DeductStock(ctx context.Context, dbName, idemKey string, items []domain.StockDeltaItem, defaultActor string) (int, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	normalized, required, err := domain.ValidateDeductItems(items)
	if err != nil {
		return 0, err
	}

	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	if cnt, ok := loadIdem[int](st, "deduct:"+idemKey); ok {
		return cnt, nil
	}

	// Phase 1: atomic validation across ALL requested products before mutating any state
	for pid, neededQty := range required {
		p, _ := findProduct(st, pid)
		if p == nil {
			return 0, apperr.NotFound("Producto no encontrado: " + pid)
		}
		if money.RoundCents(p.Stock-neededQty) < 0 {
			return 0, apperr.Conflict("Stock insuficiente para " + p.Name)
		}
	}

	// Phase 2: apply deductions and record Kardex entries
	now := nowDateStr()
	for _, it := range normalized {
		p, _ := findProduct(st, it.ProductID)
		p.Stock = money.RoundCents(p.Stock - it.Quantity)
		actor := it.Actor
		if actor == "" {
			actor = defaultActor
		}
		ref := it.ReferenceDoc
		if ref == "" {
			ref = "VENTA POS"
		}
		prependKardex(st, &domain.KardexMovement{
			ID:            r.seq.Next(dbName, domain.KardexSeqPrefix, domain.KardexSeqStart),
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
		})
	}
	saveIdem(st, "deduct:"+idemKey, len(normalized))
	return len(normalized), nil
}

func (r *Repository) RestockItems(ctx context.Context, dbName, idemKey string, items []domain.StockDeltaItem, defaultActor string) (int, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	normalized, err := domain.ValidateRestockItems(items)
	if err != nil {
		return 0, err
	}

	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	if cnt, ok := loadIdem[int](st, "restock-batch:"+idemKey); ok {
		return cnt, nil
	}

	for _, it := range normalized {
		if p, _ := findProduct(st, it.ProductID); p == nil {
			return 0, apperr.NotFound("Producto no encontrado: " + it.ProductID)
		}
	}

	now := nowDateStr()
	for _, it := range normalized {
		p, _ := findProduct(st, it.ProductID)
		inQty, effCost, applyErr := domain.ApplyProductRestock(p, it.Quantity, it.UnitCost, "", "")
		if applyErr != nil {
			return 0, applyErr
		}
		actor := it.Actor
		if actor == "" {
			actor = defaultActor
		}
		ref := it.ReferenceDoc
		if ref == "" {
			ref = "ENTRADA INVENTARIO"
		}
		prependKardex(st, &domain.KardexMovement{
			ID:            r.seq.Next(dbName, domain.KardexSeqPrefix, domain.KardexSeqStart),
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
		})
	}
	saveIdem(st, "restock-batch:"+idemKey, len(normalized))
	return len(normalized), nil
}
