package memory

import (
	"context"
	"ms-comandas/internal/domain"
	"ms-comandas/internal/platform/authguard"
	"ms-comandas/internal/platform/apperr"
	"ms-comandas/internal/platform/seqmem"
	"strings"
	"sync"
)

const demoDBName = "db_demo_empresa"

func isDemo(dbName string) bool {
	return strings.TrimSpace(dbName) == demoDBName
}

func tableSeqBase(dbName string) int {
	if isDemo(dbName) {
		return domain.DemoBaseTableSeq
	}
	return domain.BaseTableSeq
}

func menuSeqBase(dbName string) int {
	if isDemo(dbName) {
		return domain.DemoBaseMenuSeq
	}
	return domain.BaseMenuSeq
}

func waiterSeqBase(dbName string) int {
	if isDemo(dbName) {
		return domain.DemoBaseWaiterSeq
	}
	return domain.BaseWaiterSeq
}

func orderSeqBase(dbName string) int {
	if isDemo(dbName) {
		return domain.DemoBaseOrderSeq
	}
	return domain.BaseOrderSeq
}

type tenantStore struct {
	tables      []domain.DiningTable
	menuItems   []domain.MenuItem
	waiters     []domain.Waiter
	history     []domain.OrderHistoryRecord
	idemTables  map[string]domain.DiningTable
	idemMenu    map[string]domain.MenuItem
	idemWaiters map[string]domain.Waiter
	idemOrders  map[string]domain.DiningTable
	idemAddItem map[string]domain.DiningTable
	idemCleared map[string]bool
}

type Repository struct {
	mu      sync.Mutex
	seq     *seqmem.MemoryGenerator
	tenants map[string]*tenantStore
}

var _ domain.Repository = (*Repository)(nil)

func NewRepository() *Repository {
	return &Repository{
		seq:     seqmem.NewMemory(),
		tenants: make(map[string]*tenantStore),
	}
}

func (r *Repository) ensureTenantLocked(dbName string) *tenantStore {
	if st, ok := r.tenants[dbName]; ok {
		return st
	}
	if !isDemo(dbName) {
		st := &tenantStore{
			tables:      []domain.DiningTable{},
			menuItems:   []domain.MenuItem{},
			waiters:     []domain.Waiter{},
			history:     []domain.OrderHistoryRecord{},
			idemTables:  make(map[string]domain.DiningTable),
			idemMenu:    make(map[string]domain.MenuItem),
			idemWaiters: make(map[string]domain.Waiter),
			idemOrders:  make(map[string]domain.DiningTable),
			idemAddItem: make(map[string]domain.DiningTable),
			idemCleared: make(map[string]bool),
		}
		r.tenants[dbName] = st
		return st
	}
	st := &tenantStore{
		menuItems:   domain.DemoMenuItems(),
		tables:      domain.DemoDiningTables(),
		waiters:     domain.DemoWaiters(),
		history:     domain.DemoOrderHistory(),
		idemTables:  make(map[string]domain.DiningTable),
		idemMenu:    make(map[string]domain.MenuItem),
		idemWaiters: make(map[string]domain.Waiter),
		idemOrders:  make(map[string]domain.DiningTable),
		idemAddItem: make(map[string]domain.DiningTable),
		idemCleared: make(map[string]bool),
	}
	r.tenants[dbName] = st
	return st
}

func resolveMenuDefaults(menu []domain.MenuItem, in domain.AddOrderItemInput) domain.AddOrderItemInput {
	if in.ProductID != "" && (strings.TrimSpace(in.Name) == "" || in.Price <= 0) {
		for _, m := range menu {
			if m.ID == in.ProductID || strings.EqualFold(m.Code, in.ProductID) {
				if strings.TrimSpace(in.Name) == "" {
					in.Name = m.Name
				}
				if in.Price <= 0 {
					in.Price = m.SalePrice
				}
				break
			}
		}
	}
	return in
}

func (r *Repository) GetState(ctx context.Context, dbName string) (domain.GastroState, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	tables := make([]domain.DiningTable, len(st.tables))
	for i := range st.tables {
		cloned := st.tables[i].Clone()
		cloned.NormalizeState()
		tables[i] = cloned
	}
	menu := make([]domain.MenuItem, len(st.menuItems))
	copy(menu, st.menuItems)

	waiters := make([]domain.Waiter, len(st.waiters))
	copy(waiters, st.waiters)

	history := make([]domain.OrderHistoryRecord, len(st.history))
	for i := range st.history {
		history[i] = st.history[i].Clone()
	}

	return domain.GastroState{
		NextMenuCode:   r.seq.Peek(dbName, "MNU", menuSeqBase(dbName)),
		NextWaiterCode: r.seq.Peek(dbName, "MSR", waiterSeqBase(dbName)),
		Tables:         tables,
		Products:       menu,
		Waiters:        waiters,
		OrderHistory:   history,
	}, nil
}

func (r *Repository) CreateTable(ctx context.Context, dbName, idemKey string, in domain.CreateTableInput) (domain.DiningTable, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		if prev, ok := st.idemTables[cleanKey]; ok {
			return prev.Clone(), nil
		}
	}

	seqCode := r.seq.Next(dbName, "TBL", tableSeqBase(dbName))
	tbl, err := domain.BuildDiningTable(seqCode, in)
	if err != nil {
		return domain.DiningTable{}, err
	}
	st.tables = append(st.tables, tbl.Clone())
	if cleanKey != "" {
		st.idemTables[cleanKey] = tbl.Clone()
	}
	return tbl.Clone(), nil
}

func (r *Repository) UpdateTable(ctx context.Context, dbName, tableID string, in domain.UpdateTableInput) (domain.DiningTable, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	for i := range st.tables {
		if st.tables[i].ID == tableID {
			candidate := st.tables[i].Clone()
			candidate.NormalizeState()
			if err := candidate.ApplyTableUpdate(in); err != nil {
				return domain.DiningTable{}, err
			}
			st.tables[i] = candidate
			return candidate.Clone(), nil
		}
	}
	return domain.DiningTable{}, apperr.NotFound("Mesa no encontrada")
}

func (r *Repository) DeleteTable(ctx context.Context, dbName, tableID string) error {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	for i := range st.tables {
		if st.tables[i].ID == tableID {
			if len(st.tables[i].Items) > 0 {
				return apperr.Conflict("No se puede eliminar una mesa con consumos activos; liquida o retira los platos primero")
			}
			st.tables = append(st.tables[:i], st.tables[i+1:]...)
			return nil
		}
	}
	return apperr.NotFound("Mesa no encontrada")
}

func (r *Repository) CreateMenuItem(ctx context.Context, dbName, idemKey string, in domain.CreateMenuItemInput) (domain.MenuItem, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		if prev, ok := st.idemMenu[cleanKey]; ok {
			return prev, nil
		}
	}

	seqCode := r.seq.Next(dbName, "MNU", menuSeqBase(dbName))
	item, err := domain.BuildMenuItem(seqCode, in)
	if err != nil {
		return domain.MenuItem{}, err
	}
	st.menuItems = append(st.menuItems, item)
	if cleanKey != "" {
		st.idemMenu[cleanKey] = item
	}
	return item, nil
}

func (r *Repository) UpdateMenuItem(ctx context.Context, dbName, itemID string, in domain.UpdateMenuItemInput) (domain.MenuItem, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	for i := range st.menuItems {
		if st.menuItems[i].ID == itemID || strings.EqualFold(st.menuItems[i].Code, itemID) {
			candidate := st.menuItems[i]
			if err := candidate.ApplyMenuItemUpdate(in); err != nil {
				return domain.MenuItem{}, err
			}
			st.menuItems[i] = candidate
			return candidate, nil
		}
	}
	return domain.MenuItem{}, apperr.NotFound("Plato o servicio no encontrado en la carta")
}

func (r *Repository) DeleteMenuItem(ctx context.Context, dbName, itemID string) error {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	for i := range st.menuItems {
		if st.menuItems[i].ID == itemID || strings.EqualFold(st.menuItems[i].Code, itemID) {
			st.menuItems = append(st.menuItems[:i], st.menuItems[i+1:]...)
			return nil
		}
	}
	return apperr.NotFound("Plato o servicio no encontrado en la carta")
}

func (r *Repository) CreateWaiter(ctx context.Context, dbName, idemKey string, in domain.CreateWaiterInput) (domain.Waiter, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		if prev, ok := st.idemWaiters[cleanKey]; ok {
			return prev, nil
		}
	}

	seqCode := r.seq.Next(dbName, "MSR", waiterSeqBase(dbName))
	waiter, err := domain.BuildWaiter(seqCode, in)
	if err != nil {
		return domain.Waiter{}, err
	}
	st.waiters = append(st.waiters, waiter)
	if cleanKey != "" {
		st.idemWaiters[cleanKey] = waiter
	}
	return waiter, nil
}

func (r *Repository) UpdateWaiter(ctx context.Context, dbName, waiterID string, in domain.UpdateWaiterInput) (domain.Waiter, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	for i := range st.waiters {
		if st.waiters[i].ID == waiterID || strings.EqualFold(st.waiters[i].Code, waiterID) {
			candidate := st.waiters[i]
			if err := candidate.ApplyWaiterUpdate(in); err != nil {
				return domain.Waiter{}, err
			}
			st.waiters[i] = candidate
			return candidate, nil
		}
	}
	return domain.Waiter{}, apperr.NotFound("Mesero no encontrado")
}

func (r *Repository) DeleteWaiter(ctx context.Context, dbName, waiterID string) error {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	for i := range st.waiters {
		if st.waiters[i].ID == waiterID || strings.EqualFold(st.waiters[i].Code, waiterID) {
			st.waiters = append(st.waiters[:i], st.waiters[i+1:]...)
			return nil
		}
	}
	return apperr.NotFound("Mesero no encontrado")
}
