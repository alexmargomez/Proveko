package application

import (
	"context"
	"strings"

	"ms-taquilla/internal/platform/apperr"
	"ms-taquilla/internal/domain"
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

func (s *Service) GetAll(ctx context.Context) (*domain.AllState, error) {
	if err := domain.CheckModule(ctx, domain.ModuleKeyTickets); err != nil {
		return nil, err
	}
	tc, err := requireTenantScope(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.GetAll(ctx, tc.TenantID)
}

func (s *Service) CreateEvent(ctx context.Context, in domain.CreateEventInput) (*domain.TicketingEvent, error) {
	if err := domain.CheckModule(ctx, domain.ModuleKeyTickets); err != nil {
		return nil, err
	}
	tc, err := requireTenantScope(ctx)
	if err != nil {
		return nil, err
	}
	return s.repo.CreateEvent(ctx, tc.TenantID, tc.IdempotencyKey, in)
}

func (s *Service) CreateTicket(ctx context.Context, in domain.CreateTicketInput) (*domain.Ticket, error) {
	if err := domain.CheckModule(ctx, domain.ModuleKeyTickets); err != nil {
		return nil, err
	}
	tc, err := requireTenantScope(ctx)
	if err != nil {
		return nil, err
	}
	if _, err := domain.ValidateTicketQty(in.Qty); err != nil {
		return nil, err
	}
	if strings.TrimSpace(in.EventID) == "" && strings.TrimSpace(in.EventName) == "" {
		return nil, apperr.Validation("Debes seleccionar un evento o ingresar el nombre de la función")
	}
	return s.repo.CreateTicket(ctx, tc.TenantID, tc.IdempotencyKey, in)
}
