CREATE SCHEMA IF NOT EXISTS accounting;

CREATE TABLE IF NOT EXISTS accounting.seq_counters (
  prefix TEXT PRIMARY KEY,
  current_val BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS accounting.idempotency_keys (
  scope TEXT NOT NULL,
  idem_key TEXT NOT NULL,
  response_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (scope, idem_key)
);

CREATE TABLE IF NOT EXISTS accounting.puc_accounts (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS accounting.vouchers (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  voucher_type TEXT NOT NULL DEFAULT 'CD',
  cost_center TEXT NOT NULL DEFAULT 'General',
  period_ym TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ASENTADO',
  created_by TEXT NOT NULL DEFAULT 'contador',
  debit_account_id TEXT NOT NULL REFERENCES accounting.puc_accounts(id) ON DELETE RESTRICT,
  debit_account_code TEXT NOT NULL,
  debit_account_name TEXT NOT NULL,
  credit_account_id TEXT NOT NULL REFERENCES accounting.puc_accounts(id) ON DELETE RESTRICT,
  credit_account_code TEXT NOT NULL,
  credit_account_name TEXT NOT NULL,
  third_party_id TEXT NOT NULL DEFAULT '',
  third_party_name TEXT NOT NULL,
  third_party_nit TEXT NOT NULL DEFAULT '',
  concept TEXT NOT NULL,
  amount NUMERIC(19, 2) NOT NULL CHECK (amount > 0),
  lines_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TEXT NOT NULL,
  CHECK (debit_account_id <> credit_account_id)
);

ALTER TABLE accounting.vouchers ADD COLUMN IF NOT EXISTS voucher_type TEXT NOT NULL DEFAULT 'CD';
ALTER TABLE accounting.vouchers ADD COLUMN IF NOT EXISTS cost_center TEXT NOT NULL DEFAULT 'General';
ALTER TABLE accounting.vouchers ADD COLUMN IF NOT EXISTS period_ym TEXT NOT NULL DEFAULT '';
ALTER TABLE accounting.vouchers ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'ASENTADO';
ALTER TABLE accounting.vouchers ADD COLUMN IF NOT EXISTS created_by TEXT NOT NULL DEFAULT 'contador';
ALTER TABLE accounting.vouchers ADD COLUMN IF NOT EXISTS lines_json JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS accounting.closed_periods (
  period_ym TEXT PRIMARY KEY,
  notes TEXT NOT NULL DEFAULT '',
  closed_by TEXT NOT NULL DEFAULT 'contador',
  closed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS accounting.tax_retentions (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  tax_kind TEXT NOT NULL,
  concept_code TEXT NOT NULL,
  concept_name TEXT NOT NULL,
  third_party_name TEXT NOT NULL,
  third_party_nit TEXT NOT NULL,
  nit_dv TEXT NOT NULL DEFAULT '',
  dane_code TEXT NOT NULL DEFAULT '11001',
  municipality TEXT NOT NULL DEFAULT 'Bogotá D.C.',
  period_ym TEXT NOT NULL,
  base_amount NUMERIC(19, 2) NOT NULL CHECK (base_amount > 0),
  rate_pct NUMERIC(9, 4) NOT NULL CHECK (rate_pct >= 0),
  retained_amount NUMERIC(19, 2) NOT NULL CHECK (retained_amount >= 0),
  voucher_code TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT 'contador',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS accounting.working_papers (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  paper_type TEXT NOT NULL,
  title TEXT NOT NULL,
  period_ym TEXT NOT NULL DEFAULT '',
  third_party_nit TEXT NOT NULL DEFAULT '',
  summary_value NUMERIC(19, 2) NOT NULL DEFAULT 0,
  verdict TEXT NOT NULL DEFAULT '',
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by TEXT NOT NULL DEFAULT 'contador',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_accounting_puc_code ON accounting.puc_accounts (code);
CREATE INDEX IF NOT EXISTS idx_accounting_vouchers_debit ON accounting.vouchers (debit_account_id);
CREATE INDEX IF NOT EXISTS idx_accounting_vouchers_credit ON accounting.vouchers (credit_account_id);
CREATE INDEX IF NOT EXISTS idx_accounting_vouchers_created ON accounting.vouchers (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_accounting_retentions_period ON accounting.tax_retentions (period_ym DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_accounting_papers_created ON accounting.working_papers (created_at DESC);
