package application

import (
	"context"
	"strings"

	"ms-reportes/internal/platform/apperr"
	"ms-reportes/internal/domain"
)

type Service struct {
	repo domain.Repository
}

func NewService(repo domain.Repository) *Service {
	return &Service{repo: repo}
}

func requireTenantScope(ctx context.Context) (domain.TenantScope, error) {
	tc := domain.ScopeFromContext(ctx)
	if strings.TrimSpace(tc.TenantID) == "" {
		return tc, apperr.Unauthorized("Contexto de base de datos de tenant no disponible")
	}
	return tc, nil
}

func checkReportModule(ctx context.Context) error {
	if domain.HasModule(ctx, domain.ModuleKeyReporting) || domain.HasModule(ctx, "cortes_ejecutivos") {
		return nil
	}
	return domain.CheckModule(ctx, domain.ModuleKeyReporting)
}

func (s *Service) ListSnapshots(ctx context.Context) (*domain.SnapshotsState, error) {
	if err := checkReportModule(ctx); err != nil {
		return nil, err
	}
	tc, err := requireTenantScope(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.ListSnapshots(ctx, tc.TenantID)
}

func (s *Service) CreateSnapshot(ctx context.Context, in domain.CreateSnapshotInput) (*domain.ExecutiveSnapshot, error) {
	if err := checkReportModule(ctx); err != nil {
		return nil, err
	}
	tc, err := requireTenantScope(ctx)
	if err != nil {
		return nil, err
	}
	if _, err := domain.NewExecutiveSnapshot("TMP", tc.Actor, in, ""); err != nil {
		return nil, err
	}
	return s.repo.CreateSnapshot(ctx, tc.TenantID, tc.IdempotencyKey, tc.Actor, in)
}

func (s *Service) GetExecutiveReport(ctx context.Context) (*domain.ExecutiveReport, error) {
	state, err := s.ListSnapshots(ctx)
	if err != nil {
		return nil, err
	}
	rep := &domain.ExecutiveReport{
		NextCode:         state.NextCode,
		NextSnapshotCode: state.NextSnapshotCode,
		Snapshots:        state.Snapshots,
	}
	if len(state.Snapshots) > 0 {
		latest := state.Snapshots[0]
		rep.TotalSales = latest.TotalSales
		rep.TotalCollected = latest.TotalCollected
		rep.TotalPendingReceivables = latest.TotalPendingReceivables
		rep.TotalExpenses = latest.TotalExpenses
		rep.NetOperatingProfit = latest.NetOperatingProfit
		rep.InventoryCostValue = latest.InventoryCostValue
		rep.InventorySaleValue = latest.InventorySaleValue
		rep.LowStockCount = latest.LowStockCount
		rep.CustomersCount = latest.CustomersCount
	}
	return rep, nil
}
