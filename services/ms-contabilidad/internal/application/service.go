package application

import (
	"context"
	"strings"

	"ms-contabilidad/internal/domain"
	"ms-contabilidad/internal/platform/apperr"
	"ms-contabilidad/internal/platform/authguard"
	"ms-contabilidad/internal/platform/licensegate"
)

type Service struct {
	repo domain.Repository
}

func NewService(repo domain.Repository) *Service {
	return &Service{repo: repo}
}

func requireDBName(ctx context.Context) (authguard.TenantContext, error) {
	tc := authguard.FromContext(ctx)
	if strings.TrimSpace(tc.DBName) == "" {
		return tc, apperr.Unauthorized("Contexto de base de datos de tenant no disponible")
	}
	return tc, nil
}

func checkAnyAccountingModule(ctx context.Context) error {
	for _, mk := range domain.AllAccountingModules() {
		if licensegate.HasModule(ctx, mk) {
			return nil
		}
	}
	return licensegate.CheckModule(ctx, domain.ModuleKeyAccounting)
}

func (s *Service) GetAll(ctx context.Context) (*domain.AllState, error) {
	if err := checkAnyAccountingModule(ctx); err != nil {
		return nil, err
	}
	tc, err := requireDBName(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.GetAll(ctx, tc.DBName)
}

func (s *Service) CreatePucAccount(ctx context.Context, in domain.CreatePucAccountInput) (*domain.PucAccount, error) {
	if err := checkAnyAccountingModule(ctx); err != nil {
		return nil, err
	}
	tc, err := requireDBName(ctx)
	if err != nil {
		return nil, err
	}
	if _, err := domain.ValidatePucCode(in.Code); err != nil {
		return nil, err
	}
	return s.repo.CreatePucAccount(ctx, tc.DBName, tc.IdempotencyKey, in)
}

func (s *Service) CreateVoucher(ctx context.Context, in domain.CreateVoucherInput) (*domain.AccountingVoucher, error) {
	if err := checkAnyAccountingModule(ctx); err != nil {
		return nil, err
	}
	tc, err := requireDBName(ctx)
	if err != nil {
		return nil, err
	}
	if err := domain.ValidateVoucherBasics(in); err != nil {
		return nil, err
	}
	return s.repo.CreateVoucher(ctx, tc.DBName, tc.IdempotencyKey, tc.Username, in)
}

func (s *Service) CreateRetention(ctx context.Context, in domain.CreateRetentionInput) (*domain.TaxRetention, error) {
	if err := checkAnyAccountingModule(ctx); err != nil {
		return nil, err
	}
	tc, err := requireDBName(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.CreateRetention(ctx, tc.DBName, tc.IdempotencyKey, tc.Username, in)
}

func (s *Service) CreateWorkingPaper(ctx context.Context, in domain.CreateWorkingPaperInput) (*domain.WorkingPaper, error) {
	if err := checkAnyAccountingModule(ctx); err != nil {
		return nil, err
	}
	tc, err := requireDBName(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.CreateWorkingPaper(ctx, tc.DBName, tc.IdempotencyKey, tc.Username, in)
}

func (s *Service) ClosePeriod(ctx context.Context, in domain.ClosePeriodInput) (*domain.ClosedPeriod, error) {
	if err := checkAnyAccountingModule(ctx); err != nil {
		return nil, err
	}
	tc, err := requireDBName(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ClosePeriod(ctx, tc.DBName, tc.Username, in)
}

func (s *Service) ReopenPeriod(ctx context.Context, periodYM string) error {
	if err := checkAnyAccountingModule(ctx); err != nil {
		return err
	}
	tc, err := requireDBName(ctx)
	if err != nil {
		return err
	}
	return s.repo.ReopenPeriod(ctx, tc.DBName, periodYM)
}

func (s *Service) ValidateNit(ctx context.Context, nit string) (domain.NitValidationResult, error) {
	if err := checkAnyAccountingModule(ctx); err != nil {
		return domain.NitValidationResult{}, err
	}
	return domain.ComputeNitDV(nit), nil
}

func (s *Service) AuditUgpp(ctx context.Context, in domain.UgppAuditInput) (*domain.UgppAuditResult, error) {
	if err := checkAnyAccountingModule(ctx); err != nil {
		return nil, err
	}
	return domain.AuditUgppPayroll(in)
}

func (s *Service) SimulateRst(ctx context.Context, in domain.RstSimulationInput) (*domain.RstSimulationResult, error) {
	if err := checkAnyAccountingModule(ctx); err != nil {
		return nil, err
	}
	return domain.CompareOrdinaryVsRst(in)
}

func (s *Service) CalculateSanction(ctx context.Context, in domain.SanctionCalcInput) (*domain.SanctionCalcResult, error) {
	if err := checkAnyAccountingModule(ctx); err != nil {
		return nil, err
	}
	return domain.CalculateDianSanction(in)
}
