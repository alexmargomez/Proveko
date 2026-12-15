package domain

import "context"

type Repository interface {
	GetAll(ctx context.Context, dbName string) (*AllState, error)
	CreatePucAccount(ctx context.Context, dbName, idemKey string, in CreatePucAccountInput) (*PucAccount, error)
	CreateVoucher(ctx context.Context, dbName, idemKey, createdBy string, in CreateVoucherInput) (*AccountingVoucher, error)
	CreateRetention(ctx context.Context, dbName, idemKey, createdBy string, in CreateRetentionInput) (*TaxRetention, error)
	CreateWorkingPaper(ctx context.Context, dbName, idemKey, createdBy string, in CreateWorkingPaperInput) (*WorkingPaper, error)
	ClosePeriod(ctx context.Context, dbName, closedBy string, in ClosePeriodInput) (*ClosedPeriod, error)
	ReopenPeriod(ctx context.Context, dbName, periodYM string) error
}
