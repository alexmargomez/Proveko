package commands

import (
	"context"
	"errors"
	"fmt"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"proveko-cli/internal/migrator"
	"proveko-cli/internal/workspace"
)

func RunMigrate(root string, args []string) error {
	if len(args) == 0 {
		return errors.New("usage: proveko migrate status|up [--service ms-<name>] [--tenant <id>] [--target <version>]")
	}
	action := args[0]
	if action != "status" && action != "up" {
		return fmt.Errorf("unknown migrate action %q (expected status or up)", action)
	}
	var serviceFilter, tenantFilter, targetVersion string
	for i := 1; i < len(args); i++ {
		switch args[i] {
		case "--service":
			if i+1 < len(args) {
				i++
				serviceFilter = strings.TrimSpace(args[i])
			}
		case "--tenant":
			if i+1 < len(args) {
				i++
				tenantFilter = strings.TrimSpace(args[i])
			}
		case "--target":
			if i+1 < len(args) {
				i++
				targetVersion = strings.TrimSpace(args[i])
			}
		}
	}

	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer cancel()

	controlDB := envOr("POSTGRES_DB", "control_plane_db")
	ctrlPool, err := openPGPool(ctx, controlDB)
	if err != nil {
		return fmt.Errorf("connect control database %s: %w", controlDB, err)
	}
	defer ctrlPool.Close()

	// 1. Control-plane migrations (core & ms-admin)
	if serviceFilter == "" || serviceFilter == "core" || serviceFilter == "ms-core" {
		migDir, schema, _ := resolveMigrationTarget(root, "core")
		if err := runTarget(ctx, ctrlPool, action, controlDB, "ms-core", schema, migDir, targetVersion); err != nil {
			return err
		}
	}
	if serviceFilter == "" || serviceFilter == "ms-admin" {
		migDir, schema, _ := resolveMigrationTarget(root, "ms-admin")
		if _, sErr := os.Stat(migDir); sErr == nil {
			if err := runTarget(ctx, ctrlPool, action, controlDB, "ms-admin", schema, migDir, targetVersion); err != nil {
				return err
			}
		}
	}

	if serviceFilter == "core" || serviceFilter == "ms-core" || serviceFilter == "ms-admin" {
		return nil
	}

	// 2. Discover tenant databases from core_cp.tenants
	tenants, err := listTenantDBs(ctx, ctrlPool, tenantFilter)
	if err != nil {
		return err
	}
	services, err := workspace.ListServices(root)
	if err != nil {
		return err
	}

	for _, tdb := range tenants {
		tPool, pErr := openPGPool(ctx, tdb.dbName)
		if pErr != nil {
			return fmt.Errorf("connect tenant db %s (%s): %w", tdb.dbName, tdb.tenantID, pErr)
		}
		for _, svc := range services {
			if svc.ServiceKey == "ms-platform" || svc.ServiceKey == "ms-admin" {
				continue
			}
			if serviceFilter != "" && svc.ServiceKey != serviceFilter {
				continue
			}
			migDir := filepath.Join(svc.BackendDir, "migrations")
			if _, stErr := os.Stat(migDir); stErr != nil {
				continue
			}
			if err := runTarget(ctx, tPool, action, tdb.dbName, svc.ServiceKey, detectSchemaInDir(migDir, svc.SchemaName), migDir, targetVersion); err != nil {
				tPool.Close()
				return err
			}
		}
		tPool.Close()
	}
	return nil
}

type tenantDBInfo struct {
	tenantID string
	dbName   string
}

func listTenantDBs(ctx context.Context, ctrlPool *pgxpool.Pool, filter string) ([]tenantDBInfo, error) {
	rows, err := ctrlPool.Query(ctx, `SELECT id, db_name FROM core_control.tenants WHERE db_name <> '' ORDER BY id`)
	if err != nil {
		return nil, fmt.Errorf("list tenants from core_control.tenants: %w", err)
	}
	defer rows.Close()
	out := make([]tenantDBInfo, 0)
	for rows.Next() {
		var id, db string
		if err := rows.Scan(&id, &db); err != nil {
			return nil, err
		}
		if filter != "" && id != filter && db != filter {
			continue
		}
		out = append(out, tenantDBInfo{tenantID: id, dbName: db})
	}
	return out, rows.Err()
}

func runTarget(
	ctx context.Context,
	pool *pgxpool.Pool,
	action, dbName, serviceKey, schema, migDir, targetVersion string,
) error {
	files, err := migrator.LoadDirectory(migDir)
	if err != nil {
		return err
	}
	if len(files) == 0 {
		return nil
	}
	if action == "status" {
		rows, err := migrator.InspectStatus(ctx, pool, dbName, serviceKey, schema, files)
		if err != nil {
			return err
		}
		for _, r := range rows {
			fmt.Printf("%-24s %-18s %-36s %-8s %s\n", r.Database, r.Service, r.Version, r.State, r.Checksum)
		}
		return nil
	}
	n, err := migrator.ApplyPending(ctx, pool, dbName, serviceKey, schema, files, targetVersion)
	if err != nil {
		return err
	}
	fmt.Printf("[ok] %-24s %-18s applied %d pending migration(s)\n", dbName, serviceKey, n)
	return nil
}

func openPGPool(ctx context.Context, dbName string) (*pgxpool.Pool, error) {
	host := envOr("DB_HOST", "127.0.0.1")
	port := envOr("DB_PORT", "5432")
	user := envOr("DB_USER", envOr("POSTGRES_USER", "postgres"))
	pass := envOr("DB_PASSWORD", envOr("POSTGRES_PASSWORD", "change_me_postgres_secret_2026"))
	sslMode := envOr("DB_SSLMODE", "disable")
	dsn := fmt.Sprintf("postgres://%s:%s@%s:%s/%s?sslmode=%s",
		url.QueryEscape(user), url.QueryEscape(pass), host, port, dbName, sslMode)
	return pgxpool.New(ctx, dsn)
}

func envOr(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}
