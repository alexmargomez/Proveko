package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"ms-compras/internal/domain"
	"ms-compras/internal/platform/apperr"
	"ms-compras/internal/platform/sequences"
	"strings"
	"time"
)

func (r *Repository) CreateOrder(
	ctx context.Context,
	dbName, idemKey string,
	in domain.CreateOrderInput,
	inventorySynced bool,
	actor string,
) (*domain.PurchaseOrder, error) {
	p, err := r.pool(ctx, dbName)
	if err != nil {
		return nil, err
	}
	tx, err := p.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if idemKey != "" {
		var raw []byte
		err := tx.QueryRow(ctx, `
			SELECT response_json::text FROM procurement.idempotency_keys
			WHERE scope = 'order' AND idem_key = $1
		`, idemKey).Scan(&raw)
		if err == nil {
			var cached domain.PurchaseOrder
			if json.Unmarshal(raw, &cached) == nil {
				return &cached, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return nil, err
		}
	}

	var sup domain.Supplier
	err = tx.QueryRow(ctx, `
		SELECT id, code, nit, name, city, phone, email, created_at
		FROM procurement.suppliers
		WHERE id = $1
	`, strings.TrimSpace(in.SupplierID)).Scan(
		&sup.ID, &sup.Code, &sup.Nit, &sup.Name, &sup.City, &sup.Phone, &sup.Email, &sup.CreatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, apperr.NotFound("Proveedor no encontrado")
	}
	if err != nil {
		return nil, err
	}

	code, err := sequences.NextSQL(ctx, tx, domain.SchemaName, domain.OrderSeqPrefix, orderSeqStart(dbName))
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC().Format("2006-01-02 15:04")
	ord, err := domain.NewPurchaseOrder(code, &sup, in, inventorySynced, actor, now)
	if err != nil {
		return nil, err
	}

	if _, err := tx.Exec(ctx, `
		INSERT INTO procurement.purchase_orders (
			id, code, supplier_id, supplier_code, supplier_name, supplier_nit,
			product_id, product_code, product_name, warehouse_id, warehouse_name,
			qty, unit_cost, total_cost, inventory_synced, status, created_by, created_at
		) VALUES (
			$1, $2, $3, $4, $5, $6,
			$7, $8, $9, $10, $11,
			$12, $13, $14, $15, $16, $17, $18
		)
	`,
		ord.ID, ord.Code, ord.SupplierID, ord.SupplierCode, ord.SupplierName, ord.SupplierNit,
		ord.ProductID, ord.ProductCode, ord.ProductName, ord.WarehouseID, ord.WarehouseName,
		ord.Qty, ord.UnitCost, ord.TotalCost, ord.InventorySynced, ord.Status, ord.CreatedBy, ord.CreatedAt,
	); err != nil {
		return nil, err
	}

	if idemKey != "" {
		raw, err := json.Marshal(ord)
		if err != nil {
			return nil, err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO procurement.idempotency_keys (scope, idem_key, response_json)
			VALUES ('order', $1, $2::jsonb)
		`, idemKey, string(raw)); err != nil {
			return nil, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}
	return ord, nil
}

func isUniqueViolation(err error) bool {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return true
	}
	return strings.Contains(strings.ToLower(err.Error()), "duplicate key")
}

func isForeignKeyViolation(err error) bool {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23503" {
		return true
	}
	return strings.Contains(strings.ToLower(err.Error()), "foreign key")
}
