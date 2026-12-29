package memory

import (
	"context"
	"encoding/json"
	"ms-inventario/internal/domain"
	"ms-inventario/internal/platform/authguard"
	"ms-inventario/internal/platform/apperr"
	"ms-inventario/internal/platform/money"
	"ms-inventario/internal/platform/seqmem"
	"strings"
	"sync"
	"time"
)

type tenantStore struct {
	warehouses []*domain.Warehouse
	products   []*domain.Product
	kardex     []*domain.KardexMovement
	requests   []*domain.SupplyRequest
	idem       map[string][]byte
}

type Repository struct {
	mu      sync.Mutex
	seq     *seqmem.MemoryGenerator
	tenants map[string]*tenantStore
}

func NewRepository() *Repository {
	return &Repository{
		seq:     seqmem.NewMemory(),
		tenants: make(map[string]*tenantStore),
	}
}

func nowDateStr() string {
	return time.Now().Format("2006-01-02 15:04")
}

func (r *Repository) ensureTenantLocked(dbName string) *tenantStore {
	if st, ok := r.tenants[dbName]; ok {
		return st
	}
	if strings.TrimSpace(dbName) != "db_demo_empresa" {
		wh1 := &domain.Warehouse{
			ID:       "wh-principal",
			Code:     r.seq.Next(dbName, domain.WarehouseSeqPrefix, 0),
			Name:     "Bodega Principal",
			Location: "Sede Principal",
			Manager:  "",
		}
		st := &tenantStore{
			warehouses: []*domain.Warehouse{wh1},
			products:   []*domain.Product{},
			kardex:     []*domain.KardexMovement{},
			requests:   []*domain.SupplyRequest{},
			idem:       make(map[string][]byte),
		}
		r.tenants[dbName] = st
		return st
	}

	wh1Code := r.seq.Next(dbName, domain.WarehouseSeqPrefix, domain.WarehouseSeqStart)
	wh2Code := r.seq.Next(dbName, domain.WarehouseSeqPrefix, domain.WarehouseSeqStart)
	p1Code := r.seq.Next(dbName, domain.ProductSeqPrefix, domain.ProductSeqStart)
	p2Code := r.seq.Next(dbName, domain.ProductSeqPrefix, domain.ProductSeqStart)

	wh1 := &domain.Warehouse{
		ID:       "wh-principal",
		Code:     wh1Code,
		Name:     "Bodega Central Principal",
		Location: "Sede Principal",
		Manager:  "Coordinación Logística",
	}
	wh2 := &domain.Warehouse{
		ID:       "wh-auxiliar",
		Code:     wh2Code,
		Name:     "Bodega Punto de Venta",
		Location: "Mostrador Comercial",
		Manager:  "Jefatura de Sala",
	}
	p1 := &domain.Product{
		ID:            "prd-seed-1",
		Code:          p1Code,
		Name:          "Kit Mantenimiento Preventivo",
		Category:      "Repuestos e Insumos",
		WarehouseID:   wh1.ID,
		WarehouseName: wh1.Name,
		CostPrice:     42000,
		SalePrice:     68000,
		TaxPct:        19,
		Stock:         25,
		MinStock:      5,
		LotCode:       "LT-2026-A",
		ExpiryDate:    "2028-12-31",
	}
	p2 := &domain.Product{
		ID:            "prd-seed-2",
		Code:          p2Code,
		Name:          "Lubricante Sintético Multigrado 1L",
		Category:      "Lubricantes",
		WarehouseID:   wh1.ID,
		WarehouseName: wh1.Name,
		CostPrice:     28000,
		SalePrice:     45000,
		TaxPct:        19,
		Stock:         40,
		MinStock:      8,
		LotCode:       "LT-2026-B",
		ExpiryDate:    "2028-06-30",
	}
	now := nowDateStr()
	st := &tenantStore{
		warehouses: []*domain.Warehouse{wh1, wh2},
		products:   []*domain.Product{p1, p2},
		kardex: []*domain.KardexMovement{
			{
				ID:            r.seq.Next(dbName, domain.KardexSeqPrefix, domain.KardexSeqStart),
				Date:          now,
				Type:          domain.MovementSaldoInicial,
				ProductID:     p1.ID,
				ProductCode:   p1.Code,
				ProductName:   p1.Name,
				WarehouseID:   wh1.ID,
				WarehouseName: wh1.Name,
				Qty:           p1.Stock,
				UnitCost:      p1.CostPrice,
				BalanceAfter:  p1.Stock,
				Reference:     "APERTURA INVENTARIO",
				Actor:         "sistema",
			},
			{
				ID:            r.seq.Next(dbName, domain.KardexSeqPrefix, domain.KardexSeqStart),
				Date:          now,
				Type:          domain.MovementSaldoInicial,
				ProductID:     p2.ID,
				ProductCode:   p2.Code,
				ProductName:   p2.Name,
				WarehouseID:   wh1.ID,
				WarehouseName: wh1.Name,
				Qty:           p2.Stock,
				UnitCost:      p2.CostPrice,
				BalanceAfter:  p2.Stock,
				Reference:     "APERTURA INVENTARIO",
				Actor:         "sistema",
			},
		},
		requests: []*domain.SupplyRequest{},
		idem:     make(map[string][]byte),
	}
	r.tenants[dbName] = st
	return st
}

func saveIdem[T any](st *tenantStore, key string, val T) {
	if k := strings.TrimSpace(key); k != "" && !strings.HasSuffix(k, ":") {
		if b, err := json.Marshal(val); err == nil {
			st.idem[k] = b
		}
	}
}

func loadIdem[T any](st *tenantStore, key string) (T, bool) {
	var zero T
	k := strings.TrimSpace(key)
	if k == "" || strings.HasSuffix(k, ":") {
		return zero, false
	}
	raw, ok := st.idem[k]
	if !ok {
		return zero, false
	}
	var out T
	if err := json.Unmarshal(raw, &out); err != nil {
		return zero, false
	}
	return out, true
}

func prependKardex(st *tenantStore, m *domain.KardexMovement) {
	st.kardex = append([]*domain.KardexMovement{m}, st.kardex...)
}

func findWarehouse(st *tenantStore, id string) *domain.Warehouse {
	trimmed := strings.TrimSpace(id)
	if trimmed == "" && len(st.warehouses) > 0 {
		return st.warehouses[0]
	}
	for _, w := range st.warehouses {
		if w.ID == trimmed || strings.EqualFold(w.Code, trimmed) {
			return w
		}
	}
	return nil
}

func findProduct(st *tenantStore, id string) (*domain.Product, int) {
	trimmed := strings.TrimSpace(id)
	for i, p := range st.products {
		if p.ID == trimmed {
			return p, i
		}
	}
	bestIdx := -1
	for i, p := range st.products {
		if strings.EqualFold(p.Code, trimmed) {
			if bestIdx < 0 || p.Stock > st.products[bestIdx].Stock {
				bestIdx = i
			}
		}
	}
	if bestIdx >= 0 {
		return st.products[bestIdx], bestIdx
	}
	return nil, -1
}

func (r *Repository) GetAll(ctx context.Context, dbName string) (*domain.InventoryState, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	prods := make([]*domain.Product, len(st.products))
	for i, p := range st.products {
		prods[i] = p.Clone()
	}
	whs := make([]*domain.Warehouse, len(st.warehouses))
	for i, w := range st.warehouses {
		whs[i] = w.Clone()
	}
	kdx := make([]*domain.KardexMovement, len(st.kardex))
	for i, k := range st.kardex {
		kdx[i] = k.Clone()
	}
	reqs := make([]*domain.SupplyRequest, len(st.requests))
	for i, rq := range st.requests {
		reqs[i] = rq.Clone()
	}

	return &domain.InventoryState{
		NextProductCode:   r.seq.Peek(dbName, domain.ProductSeqPrefix, domain.ProductSeqStart),
		NextWarehouseCode: r.seq.Peek(dbName, domain.WarehouseSeqPrefix, domain.WarehouseSeqStart),
		NextRequestCode:   r.seq.Peek(dbName, domain.RequestSeqPrefix, domain.RequestSeqStart),
		Products:          prods,
		Warehouses:        whs,
		Kardex:            kdx,
		Requests:          reqs,
	}, nil
}

func (r *Repository) CreateProduct(ctx context.Context, dbName, idemKey string, in domain.CreateProductInput, actor string) (*domain.Product, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	if cached, ok := loadIdem[*domain.Product](st, "prod:"+idemKey); ok && cached != nil {
		return cached.Clone(), nil
	}

	wh := findWarehouse(st, in.WarehouseID)
	if wh == nil {
		return nil, apperr.Validation("Debe asociar el producto a una bodega válida")
	}
	code := r.seq.Next(dbName, domain.ProductSeqPrefix, domain.ProductSeqStart)
	prod, err := domain.NewProduct(money.NewID("prd"), code, wh, in)
	if err != nil {
		return nil, err
	}
	st.products = append([]*domain.Product{prod}, st.products...)

	if prod.Stock > 0 {
		prependKardex(st, &domain.KardexMovement{
			ID:            r.seq.Next(dbName, domain.KardexSeqPrefix, domain.KardexSeqStart),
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
		})
	}
	saveIdem(st, "prod:"+idemKey, prod)
	return prod.Clone(), nil
}

func (r *Repository) DeleteProduct(ctx context.Context, dbName, productID string) error {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	_, idx := findProduct(st, productID)
	if idx < 0 {
		return apperr.NotFound("Producto no encontrado")
	}
	st.products = append(st.products[:idx], st.products[idx+1:]...)
	return nil
}

func (r *Repository) AdjustProductDelta(ctx context.Context, dbName, idemKey, productID string, in domain.AdjustDeltaInput, actor string) (*domain.Product, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	if cached, ok := loadIdem[*domain.Product](st, "delta:"+idemKey); ok && cached != nil {
		return cached.Clone(), nil
	}
	prod, _ := findProduct(st, productID)
	movType, cleanDelta, err := domain.ApplyProductDelta(prod, in.Delta)
	if err != nil {
		return nil, err
	}
	qty := cleanDelta
	if qty < 0 {
		qty = -qty
	}
	ref := strings.TrimSpace(in.Reference)
	if ref == "" {
		ref = "AJUSTE MANUAL"
	}
	prependKardex(st, &domain.KardexMovement{
		ID:            r.seq.Next(dbName, domain.KardexSeqPrefix, domain.KardexSeqStart),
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
	})
	saveIdem(st, "delta:"+idemKey, prod)
	return prod.Clone(), nil
}
