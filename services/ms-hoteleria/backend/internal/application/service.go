package application

import (
	"context"
	"strings"

	"ms-hoteleria/internal/platform/apperr"
	"ms-hoteleria/internal/domain"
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

func (s *Service) GetState(ctx context.Context) (domain.HospitalityState, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.HospitalityState{}, err
	}
	if !domain.HasModule(ctx, "recepcion_habitaciones") &&
		!domain.HasModule(ctx, "tarifas_temporadas") &&
		!domain.HasModule(ctx, "historial_estadias") {
		return domain.HospitalityState{}, apperr.Forbidden("Ningún módulo hotelero está activo en la suscripción")
	}
	return s.repo.GetState(ctx, tc.TenantID)
}

func (s *Service) CreateRoom(ctx context.Context, in domain.CreateRoomInput) (domain.HotelRoom, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.HotelRoom{}, err
	}
	if !domain.HasModule(ctx, "recepcion_habitaciones") && !domain.HasModule(ctx, "tarifas_temporadas") {
		return domain.HotelRoom{}, apperr.Forbidden("No tiene módulos hoteleros habilitados para crear habitaciones")
	}
	if _, err := domain.BuildHotelRoom("RM-TMP", in); err != nil {
		return domain.HotelRoom{}, err
	}
	return s.repo.CreateRoom(ctx, tc.TenantID, tc.IdempotencyKey, in)
}

func (s *Service) CheckIn(ctx context.Context, in domain.CheckInInput) (domain.HotelRoom, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.HotelRoom{}, err
	}
	if err := domain.CheckModule(ctx, "recepcion_habitaciones"); err != nil {
		return domain.HotelRoom{}, err
	}
	norm, err := domain.ValidateCheckInInput(in)
	if err != nil {
		return domain.HotelRoom{}, err
	}
	return s.repo.CheckIn(ctx, tc.TenantID, tc.IdempotencyKey, norm)
}

func (s *Service) AddExtraCharge(ctx context.Context, roomID string, in domain.ExtraChargeInput) (domain.HotelRoom, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.HotelRoom{}, err
	}
	if err := domain.CheckFeature(ctx, "recepcion_habitaciones", "cargos_habitacion"); err != nil {
		return domain.HotelRoom{}, err
	}
	cleanRoomID := strings.TrimSpace(roomID)
	if cleanRoomID == "" {
		return domain.HotelRoom{}, apperr.Validation("El identificador de la habitación es obligatorio")
	}
	return s.repo.AddExtraCharge(ctx, tc.TenantID, tc.IdempotencyKey, cleanRoomID, in)
}

func (s *Service) CompleteRoomCheckout(ctx context.Context, idemKey, roomID, invoiceNumber string) (string, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return "", err
	}
	cleanRoomID := strings.TrimSpace(roomID)
	if cleanRoomID == "" {
		return "", apperr.Validation("El identificador de la habitación es obligatorio")
	}
	effectiveKey := strings.TrimSpace(idemKey)
	if effectiveKey == "" {
		effectiveKey = strings.TrimSpace(tc.IdempotencyKey)
	}
	return s.repo.CompleteRoomCheckout(ctx, tc.TenantID, effectiveKey, cleanRoomID, strings.TrimSpace(invoiceNumber))
}
