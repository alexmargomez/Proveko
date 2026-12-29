package application

import (
	"context"
	"strings"
	"time"

	"ms-caja/internal/platform/apperr"
	"ms-caja/internal/domain"
)

type Service struct {
	repo domain.Repository
}

func NewService(repo domain.Repository) *Service {
	return &Service{repo: repo}
}

func requireTenant(ctx context.Context) (domain.TenantScope, error) {
	tc := domain.ScopeFromContext(ctx)
	if strings.TrimSpace(tc.TenantID) == "" {
		return domain.TenantScope{}, apperr.Unauthorized("Contexto de empresa no disponible")
	}
	return tc, nil
}

func (s *Service) GetSummary(ctx context.Context) (domain.TreasurySummary, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.TreasurySummary{}, err
	}
	if !domain.HasModule(ctx, "arqueo_gastos") && !domain.HasModule(ctx, "bancos_tesoreria") {
		return domain.TreasurySummary{}, apperr.Forbidden("Ningún módulo de caja o tesorería está activo en la suscripción")
	}
	snap, err := s.repo.GetSnapshot(ctx, tc.TenantID)
	if err != nil {
		return domain.TreasurySummary{}, err
	}
	return domain.ComputeSummary(snap), nil
}

func (s *Service) CreateIncome(ctx context.Context, in domain.CreateIncomeInput) (domain.CashIncome, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.CashIncome{}, err
	}
	if err := domain.CheckModule(ctx, "arqueo_gastos"); err != nil {
		return domain.CashIncome{}, err
	}
	if _, err := domain.BuildCashIncome("ING-TMP", in, tc.Actor, time.Now()); err != nil {
		return domain.CashIncome{}, err
	}
	return s.repo.CreateIncome(ctx, tc.TenantID, tc.IdempotencyKey, in, tc.Actor)
}

func (s *Service) CreateExpense(ctx context.Context, in domain.CreateExpenseInput) (domain.Expense, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.Expense{}, err
	}
	if err := domain.CheckModule(ctx, "arqueo_gastos"); err != nil {
		return domain.Expense{}, err
	}
	if _, err := domain.BuildExpense("EGR-TMP", in, tc.Actor, time.Now()); err != nil {
		return domain.Expense{}, err
	}
	return s.repo.CreateExpense(ctx, tc.TenantID, tc.IdempotencyKey, in, tc.Actor)
}

func (s *Service) DeleteExpense(ctx context.Context, expenseID string) error {
	tc, err := requireTenant(ctx)
	if err != nil {
		return err
	}
	if err := domain.CheckModule(ctx, "arqueo_gastos"); err != nil {
		return err
	}
	cleanID := strings.TrimSpace(expenseID)
	if cleanID == "" {
		return apperr.Validation("El identificador del gasto es obligatorio")
	}
	return s.repo.DeleteExpense(ctx, tc.TenantID, cleanID)
}

func (s *Service) CreateBankMovement(ctx context.Context, in domain.CreateBankMovementInput) (domain.BankMovement, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.BankMovement{}, err
	}
	if err := domain.CheckModule(ctx, "bancos_tesoreria"); err != nil {
		return domain.BankMovement{}, err
	}
	if _, err := domain.BuildBankMovement("BCO-TMP", in, tc.Actor, time.Now()); err != nil {
		return domain.BankMovement{}, err
	}
	return s.repo.CreateBankMovement(ctx, tc.TenantID, tc.IdempotencyKey, in, tc.Actor)
}
