package postgres

import (
	"context"
	"encoding/json"
	"github.com/jackc/pgx/v5/pgxpool"
	"ms-comandas/internal/domain"
	"ms-comandas/internal/platform/authguard"
	"ms-comandas/internal/platform/dbpool"
	"ms-comandas/internal/platform/sequences"
	"ms-comandas/migrations"
	"strings"
	"sync"
)

const (
	schemaName = "gastro"
	serviceKey = "ms-comandas"
	demoDBName = "db_demo_empresa"
)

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

	if isDemo(dbName) {
		for _, w := range domain.DemoWaiters() {
			if _, err := tx.Exec(ctx, `
				INSERT INTO gastro.waiters (id, code, full_name, doc_id, phone, zone, shift, active)
				VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
				ON CONFLICT (id) DO NOTHING
			`, w.ID, w.Code, w.FullName, w.DocID, w.Phone, w.Zone, w.Shift, w.Active); err != nil {
				return nil, err
			}
		}

		for _, h := range domain.DemoOrderHistory() {
			itemsRaw, err := json.Marshal(h.Items)
			if err != nil {
				return nil, err
			}
			if _, err := tx.Exec(ctx, `
				INSERT INTO gastro.order_history (
					id, order_code, channel, table_id, table_name, zone, waiter,
					customer_name, customer_phone, delivery_address, guests, payment_hint,
					opened_at, closed_at, invoice_number, status, total, items_json
				)
				VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18::jsonb)
				ON CONFLICT (id) DO NOTHING
			`,
				h.ID, h.OrderCode, h.Channel, h.TableID, h.TableName, h.Zone, h.Waiter,
				h.CustomerName, h.CustomerPhone, h.DeliveryAddress, h.Guests, h.PaymentHint,
				h.OpenedAt, h.ClosedAt, h.InvoiceNumber, h.Status, h.Total, string(itemsRaw),
			); err != nil {
				return nil, err
			}
		}

		var hasLiveCodes bool
		if err := tx.QueryRow(ctx, `
			SELECT EXISTS(SELECT 1 FROM gastro.dining_tables WHERE order_code <> '')
		`).Scan(&hasLiveCodes); err != nil {
			return nil, err
		}

		if !hasLiveCodes {
			for _, m := range domain.DemoMenuItems() {
				if _, err := tx.Exec(ctx, `
					INSERT INTO gastro.menu_items (id, code, name, category, sale_price, tax_pct)
					VALUES ($1, $2, $3, $4, $5, $6)
					ON CONFLICT (id) DO NOTHING
				`, m.ID, m.Code, m.Name, m.Category, m.SalePrice, m.TaxPct); err != nil {
					return nil, err
				}
			}

			for _, tbl := range domain.DemoDiningTables() {
				if _, err := tx.Exec(ctx, `
					INSERT INTO gastro.dining_tables (
						id, name, zone, waiter, status, total,
						order_code, channel, order_stage, customer_name, customer_phone,
						delivery_address, guests, payment_hint, opened_at
					)
					VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
					ON CONFLICT (id) DO UPDATE SET
						status = EXCLUDED.status,
						total = EXCLUDED.total,
						order_code = EXCLUDED.order_code,
						channel = EXCLUDED.channel,
						order_stage = EXCLUDED.order_stage,
						customer_name = EXCLUDED.customer_name,
						customer_phone = EXCLUDED.customer_phone,
						delivery_address = EXCLUDED.delivery_address,
						guests = EXCLUDED.guests,
						payment_hint = EXCLUDED.payment_hint,
						opened_at = EXCLUDED.opened_at
					WHERE gastro.dining_tables.order_code = ''
				`,
					tbl.ID, tbl.Name, tbl.Zone, tbl.Waiter, tbl.Status, tbl.Total,
					tbl.OrderCode, tbl.Channel, tbl.OrderStage, tbl.CustomerName, tbl.CustomerPhone,
					tbl.DeliveryAddress, tbl.Guests, tbl.PaymentHint, tbl.OpenedAt,
				); err != nil {
					return nil, err
				}

				for _, it := range tbl.Items {
					if _, err := tx.Exec(ctx, `
						INSERT INTO gastro.table_items (item_id, table_id, product_id, name, qty, price, note)
						VALUES ($1, $2, $3, $4, $5, $6, $7)
						ON CONFLICT (item_id) DO NOTHING
					`, it.ItemID, tbl.ID, it.ProductID, it.Name, it.Qty, it.Price, it.Note); err != nil {
						return nil, err
					}
				}
			}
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

func (r *Repository) GetState(ctx context.Context, dbName string) (domain.GastroState, error) {
	pool, err := r.openAndSeed(ctx, dbName)
	if err != nil {
		return domain.GastroState{}, err
	}

	nextMenu, err := sequences.PeekSQL(ctx, pool, schemaName, "MNU", menuSeqBase(dbName))
	if err != nil {
		return domain.GastroState{}, err
	}

	nextWaiter, err := sequences.PeekSQL(ctx, pool, schemaName, "MSR", waiterSeqBase(dbName))
	if err != nil {
		return domain.GastroState{}, err
	}

	menuRows, err := pool.Query(ctx, `
		SELECT id, code, name, category, sale_price::float8, tax_pct::float8
		FROM gastro.menu_items
		ORDER BY code ASC
	`)
	if err != nil {
		return domain.GastroState{}, err
	}
	defer menuRows.Close()

	menu := []domain.MenuItem{}
	for menuRows.Next() {
		var m domain.MenuItem
		if err := menuRows.Scan(&m.ID, &m.Code, &m.Name, &m.Category, &m.SalePrice, &m.TaxPct); err != nil {
			return domain.GastroState{}, err
		}
		menu = append(menu, m)
	}
	if err := menuRows.Err(); err != nil {
		return domain.GastroState{}, err
	}

	wRows, err := pool.Query(ctx, `
		SELECT id, code, full_name, doc_id, phone, zone, shift, active
		FROM gastro.waiters
		ORDER BY code ASC
	`)
	if err != nil {
		return domain.GastroState{}, err
	}
	defer wRows.Close()

	waiters := []domain.Waiter{}
	for wRows.Next() {
		var w domain.Waiter
		if err := wRows.Scan(&w.ID, &w.Code, &w.FullName, &w.DocID, &w.Phone, &w.Zone, &w.Shift, &w.Active); err != nil {
			return domain.GastroState{}, err
		}
		waiters = append(waiters, w)
	}
	if err := wRows.Err(); err != nil {
		return domain.GastroState{}, err
	}

	tRows, err := pool.Query(ctx, `
		SELECT
			id, name, zone, waiter, status, total::float8,
			order_code, channel, order_stage, customer_name, customer_phone,
			delivery_address, guests, payment_hint, opened_at
		FROM gastro.dining_tables
		ORDER BY id ASC
	`)
	if err != nil {
		return domain.GastroState{}, err
	}
	defer tRows.Close()

	tables := []domain.DiningTable{}
	idxByID := make(map[string]int)
	for tRows.Next() {
		var t domain.DiningTable
		if err := tRows.Scan(
			&t.ID, &t.Name, &t.Zone, &t.Waiter, &t.Status, &t.Total,
			&t.OrderCode, &t.Channel, &t.OrderStage, &t.CustomerName, &t.CustomerPhone,
			&t.DeliveryAddress, &t.Guests, &t.PaymentHint, &t.OpenedAt,
		); err != nil {
			return domain.GastroState{}, err
		}
		t.Items = []domain.OrderItem{}
		idxByID[t.ID] = len(tables)
		tables = append(tables, t)
	}
	if err := tRows.Err(); err != nil {
		return domain.GastroState{}, err
	}

	itRows, err := pool.Query(ctx, `
		SELECT item_id, table_id, product_id, name, qty::float8, price::float8, note
		FROM gastro.table_items
		ORDER BY sort_order ASC, item_id ASC
	`)
	if err != nil {
		return domain.GastroState{}, err
	}
	defer itRows.Close()

	for itRows.Next() {
		var (
			tableID string
			it      domain.OrderItem
		)
		if err := itRows.Scan(&it.ItemID, &tableID, &it.ProductID, &it.Name, &it.Qty, &it.Price, &it.Note); err != nil {
			return domain.GastroState{}, err
		}
		if pos, ok := idxByID[tableID]; ok {
			tables[pos].Items = append(tables[pos].Items, it)
		}
	}
	if err := itRows.Err(); err != nil {
		return domain.GastroState{}, err
	}

	for i := range tables {
		tables[i].NormalizeState()
	}

	hRows, err := pool.Query(ctx, `
		SELECT
			id, order_code, channel, table_id, table_name, zone, waiter,
			customer_name, customer_phone, delivery_address, guests, payment_hint,
			opened_at, closed_at, invoice_number, status, total::float8, items_json::text
		FROM gastro.order_history
		ORDER BY created_at DESC, id DESC
		LIMIT 300
	`)
	if err != nil {
		return domain.GastroState{}, err
	}
	defer hRows.Close()

	history := []domain.OrderHistoryRecord{}
	for hRows.Next() {
		var (
			h        domain.OrderHistoryRecord
			itemsRaw string
		)
		if err := hRows.Scan(
			&h.ID, &h.OrderCode, &h.Channel, &h.TableID, &h.TableName, &h.Zone, &h.Waiter,
			&h.CustomerName, &h.CustomerPhone, &h.DeliveryAddress, &h.Guests, &h.PaymentHint,
			&h.OpenedAt, &h.ClosedAt, &h.InvoiceNumber, &h.Status, &h.Total, &itemsRaw,
		); err != nil {
			return domain.GastroState{}, err
		}
		h.Items = []domain.OrderItem{}
		if strings.TrimSpace(itemsRaw) != "" {
			_ = json.Unmarshal([]byte(itemsRaw), &h.Items)
		}
		history = append(history, h)
	}
	if err := hRows.Err(); err != nil {
		return domain.GastroState{}, err
	}

	return domain.GastroState{
		NextMenuCode:   nextMenu,
		NextWaiterCode: nextWaiter,
		Tables:         tables,
		Products:       menu,
		Waiters:        waiters,
		OrderHistory:   history,
	}, nil
}
