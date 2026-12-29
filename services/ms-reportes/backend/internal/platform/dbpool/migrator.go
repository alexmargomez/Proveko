package dbpool

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io/fs"
	"regexp"
	"sort"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

var createSchemaRe = regexp.MustCompile(`(?i)CREATE\s+SCHEMA\s+IF\s+NOT\s+EXISTS\s+([a-z][a-z0-9_]+)`)

func (m *Manager) OpenControlPoolFS(ctx context.Context, migrationsFS fs.FS) (*pgxpool.Pool, error) {
	if !m.HasPostgres() {
		return nil, fmt.Errorf("postgres host not configured")
	}
	pool, err := m.openControlOrBootstrap(ctx)
	if err != nil {
		return nil, err
	}
	if err := m.ensureMigratedFS(ctx, pool, m.cfg.ControlDB+"::ms-core", migrationsFS); err != nil {
		return nil, err
	}
	return pool, nil
}

func (m *Manager) OpenServicePoolFS(ctx context.Context, dbName, serviceKey string, migrationsFS fs.FS) (*pgxpool.Pool, error) {
	cleanDB, err := SanitizeTenantDBName(dbName)
	if err != nil {
		return nil, err
	}
	if !m.HasPostgres() {
		return nil, fmt.Errorf("postgres host not configured")
	}
	pool, err := m.getOrOpenPool(ctx, cleanDB)
	if err != nil {
		return nil, err
	}
	if err := m.ensureMigratedFS(ctx, pool, cleanDB+"::"+serviceKey, migrationsFS); err != nil {
		return nil, err
	}
	return pool, nil
}

func (m *Manager) ensureMigratedFS(ctx context.Context, pool *pgxpool.Pool, migKey string, migrationsFS fs.FS) error {
	m.mu.RLock()
	done := m.migrated[migKey]
	m.mu.RUnlock()
	if done {
		return nil
	}

	m.openMu.Lock()
	defer m.openMu.Unlock()

	m.mu.RLock()
	done = m.migrated[migKey]
	m.mu.RUnlock()
	if done {
		return nil
	}

	entries, err := fs.ReadDir(migrationsFS, ".")
	if err != nil {
		return err
	}
	type sqlFile struct {
		version  string
		sql      string
		checksum string
	}
	files := make([]sqlFile, 0, len(entries))
	schema := ""
	for _, e := range entries {
		if e.IsDir() || !strings.HasSuffix(e.Name(), ".sql") {
			continue
		}
		raw, rErr := fs.ReadFile(migrationsFS, e.Name())
		if rErr != nil {
			return rErr
		}
		sqlStr := string(raw)
		if schema == "" {
			if match := createSchemaRe.FindStringSubmatch(sqlStr); len(match) == 2 {
				schema = strings.ToLower(match[1])
			}
		}
		sum := sha256.Sum256(raw)
		files = append(files, sqlFile{
			version:  strings.TrimSuffix(e.Name(), ".sql"),
			sql:      sqlStr,
			checksum: hex.EncodeToString(sum[:]),
		})
	}
	if len(files) == 0 {
		return nil
	}
	if schema == "" {
		schema = "public"
	}
	sort.Slice(files, func(i, j int) bool { return files[i].version < files[j].version })

	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(hashtext($1))`, migKey); err != nil {
		return err
	}
	ctrlDDL := fmt.Sprintf(`
CREATE SCHEMA IF NOT EXISTS %s;
CREATE TABLE IF NOT EXISTS %s.schema_migrations (
	version VARCHAR(160) PRIMARY KEY,
	checksum VARCHAR(64) NOT NULL,
	execution_ms BIGINT NOT NULL DEFAULT 0,
	applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);`, schema, schema)
	if _, err := tx.Exec(ctx, ctrlDDL); err != nil {
		return err
	}

	applied := make(map[string]string)
	rows, err := tx.Query(ctx, fmt.Sprintf(`SELECT version, checksum FROM %s.schema_migrations`, schema))
	if err != nil {
		return err
	}
	for rows.Next() {
		var ver, sum string
		if sErr := rows.Scan(&ver, &sum); sErr != nil {
			rows.Close()
			return sErr
		}
		applied[ver] = sum
	}
	rows.Close()

	for _, f := range files {
		if _, exists := applied[f.version]; exists {
			continue
		}
		start := time.Now()
		if _, err := tx.Exec(ctx, f.sql); err != nil {
			return fmt.Errorf("migration %s failed: %w", f.version, err)
		}
		elapsed := time.Since(start).Milliseconds()
		if _, err := tx.Exec(
			ctx,
			fmt.Sprintf(`INSERT INTO %s.schema_migrations (version, checksum, execution_ms) VALUES ($1, $2, $3)`, schema),
			f.version, f.checksum, elapsed,
		); err != nil {
			return err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return err
	}

	m.mu.Lock()
	m.migrated[migKey] = true
	m.mu.Unlock()
	return nil
}
