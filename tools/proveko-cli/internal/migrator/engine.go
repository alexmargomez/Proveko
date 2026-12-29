package migrator

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

var validSchemaRe = regexp.MustCompile(`^[a-z][a-z0-9_]{1,60}$`)

type MigrationFile struct {
	Version  string
	Path     string
	SQL      string
	Checksum string
}

type AppliedRecord struct {
	Version     string
	Checksum    string
	ExecutionMS int64
	AppliedAt   time.Time
}

type StatusRow struct {
	Database string
	Service  string
	Version  string
	State    string
	Checksum string
}

func LoadDirectory(dir string) ([]MigrationFile, error) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return nil, err
	}
	files := make([]MigrationFile, 0, len(entries))
	for _, e := range entries {
		if e.IsDir() || !strings.HasSuffix(e.Name(), ".sql") {
			continue
		}
		full := filepath.Join(dir, e.Name())
		raw, rErr := os.ReadFile(full)
		if rErr != nil {
			return nil, rErr
		}
		sum := sha256.Sum256(raw)
		files = append(files, MigrationFile{
			Version:  strings.TrimSuffix(e.Name(), ".sql"),
			Path:     full,
			SQL:      string(raw),
			Checksum: hex.EncodeToString(sum[:]),
		})
	}
	sort.Slice(files, func(i, j int) bool { return files[i].Version < files[j].Version })
	return files, nil
}

func EnsureControlTable(ctx context.Context, pool *pgxpool.Pool, schema string) error {
	if !validSchemaRe.MatchString(schema) {
		return fmt.Errorf("invalid schema identifier: %q", schema)
	}
	ddl := fmt.Sprintf(`
CREATE SCHEMA IF NOT EXISTS %s;
CREATE TABLE IF NOT EXISTS %s.schema_migrations (
	version VARCHAR(160) PRIMARY KEY,
	checksum VARCHAR(64) NOT NULL,
	execution_ms BIGINT NOT NULL DEFAULT 0,
	applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);`, schema, schema)
	_, err := pool.Exec(ctx, ddl)
	return err
}

func InspectStatus(
	ctx context.Context,
	pool *pgxpool.Pool,
	dbName, serviceKey, schema string,
	files []MigrationFile,
) ([]StatusRow, error) {
	if err := EnsureControlTable(ctx, pool, schema); err != nil {
		return nil, err
	}
	applied, err := readAppliedMap(ctx, pool, schema)
	if err != nil {
		return nil, err
	}
	rows := make([]StatusRow, 0, len(files))
	for _, f := range files {
		state := "PENDING"
		if rec, ok := applied[f.Version]; ok {
			if rec.Checksum != f.Checksum {
				state = "DRIFT"
			} else {
				state = "APPLIED"
			}
		}
		rows = append(rows, StatusRow{
			Database: dbName,
			Service:  serviceKey,
			Version:  f.Version,
			State:    state,
			Checksum: f.Checksum[:12],
		})
	}
	return rows, nil
}

func ApplyPending(
	ctx context.Context,
	pool *pgxpool.Pool,
	dbName, serviceKey, schema string,
	files []MigrationFile,
	targetVersion string,
) (int, error) {
	if !validSchemaRe.MatchString(schema) {
		return 0, fmt.Errorf("invalid schema identifier: %q", schema)
	}
	if err := EnsureControlTable(ctx, pool, schema); err != nil {
		return 0, err
	}

	tx, err := pool.Begin(ctx)
	if err != nil {
		return 0, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	lockKey := dbName + "::" + serviceKey + "::migrations"
	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock(hashtext($1))`, lockKey); err != nil {
		return 0, err
	}

	applied := make(map[string]string)
	q := fmt.Sprintf(`SELECT version, checksum FROM %s.schema_migrations`, schema)
	r, err := tx.Query(ctx, q)
	if err != nil {
		return 0, err
	}
	for r.Next() {
		var ver, sum string
		if sErr := r.Scan(&ver, &sum); sErr != nil {
			r.Close()
			return 0, sErr
		}
		applied[ver] = sum
	}
	r.Close()

	appliedCount := 0
	for _, f := range files {
		if targetVersion != "" && f.Version != targetVersion {
			continue
		}
		if prevSum, ok := applied[f.Version]; ok {
			if prevSum != f.Checksum {
				return appliedCount, fmt.Errorf(
					"[%s/%s] checksum mismatch on already applied migration %s (expected %s, got %s)",
					dbName, serviceKey, f.Version, prevSum[:12], f.Checksum[:12],
				)
			}
			continue
		}
		start := time.Now()
		if _, err := tx.Exec(ctx, f.SQL); err != nil {
			return appliedCount, fmt.Errorf("[%s/%s] migration %s failed: %w", dbName, serviceKey, f.Version, err)
		}
		elapsed := time.Since(start).Milliseconds()
		ins := fmt.Sprintf(
			`INSERT INTO %s.schema_migrations (version, checksum, execution_ms) VALUES ($1, $2, $3)`,
			schema,
		)
		if _, err := tx.Exec(ctx, ins, f.Version, f.Checksum, elapsed); err != nil {
			return appliedCount, err
		}
		appliedCount++
	}

	if err := tx.Commit(ctx); err != nil {
		return appliedCount, err
	}
	return appliedCount, nil
}

func readAppliedMap(ctx context.Context, pool *pgxpool.Pool, schema string) (map[string]AppliedRecord, error) {
	q := fmt.Sprintf(`SELECT version, checksum, execution_ms, applied_at FROM %s.schema_migrations`, schema)
	rows, err := pool.Query(ctx, q)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make(map[string]AppliedRecord)
	for rows.Next() {
		var rec AppliedRecord
		if err := rows.Scan(&rec.Version, &rec.Checksum, &rec.ExecutionMS, &rec.AppliedAt); err != nil {
			return nil, err
		}
		out[rec.Version] = rec
	}
	return out, rows.Err()
}
