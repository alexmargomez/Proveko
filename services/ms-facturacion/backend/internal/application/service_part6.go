package application

import (
	"context"
	"math"
	"ms-facturacion/internal/domain"
	"ms-facturacion/internal/platform/apperr"
	"ms-facturacion/internal/platform/money"
	"strings"
	"time"
)

func (s *Service) UpdateAdjustmentNote(ctx context.Context, noteID string, in domain.UpdateAdjustmentNoteInput) (domain.AdjustmentNote, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.AdjustmentNote{}, err
	}
	if err := domain.CheckModule(ctx, "notas_ajuste"); err != nil {
		return domain.AdjustmentNote{}, err
	}

	existing, err := s.repo.GetAdjustmentNoteByID(ctx, tc.TenantID, noteID)
	if err != nil {
		return domain.AdjustmentNote{}, err
	}
	if existing == nil {
		return domain.AdjustmentNote{}, apperr.NotFound("La nota solicitada no existe")
	}
	if existing.DianStage == domain.DianStageEnviada || existing.DianStage == domain.DianStageAceptada {
		return domain.AdjustmentNote{}, apperr.Validation("No se puede editar una nota ya enviada o aceptada por la DIAN")
	}

	reasonCode := strings.TrimSpace(in.ReasonCode)
	if reasonCode == "" {
		reasonCode = existing.ReasonCode
	}
	reasonDesc := strings.TrimSpace(in.ReasonDescription)
	if reasonDesc == "" {
		reasonDesc = domain.DefaultReasonDescription(existing.NoteKind, reasonCode)
	}
	customerName := strings.TrimSpace(in.CustomerName)
	if customerName == "" {
		customerName = existing.CustomerName
	}
	customerNIT := strings.TrimSpace(in.CustomerNIT)
	if customerNIT == "" {
		customerNIT = existing.CustomerNIT
	}

	if existing.DocStatus == domain.DocStatusBorrador {
		noteKind := existing.NoteKind
		if strings.TrimSpace(in.NoteKind) != "" {
			if parsedKind, kErr := normalizeNoteKind(in.NoteKind); kErr == nil {
				noteKind = parsedKind
			}
		}
		rawItems := in.Items
		if len(rawItems) == 0 {
			rawItems = existing.Items
		}
		items, subtotal, err := s.normalizeAndPriceItems(ctx, rawItems, false)
		if err != nil {
			return domain.AdjustmentNote{}, err
		}
		taxTotal := 0.0
		for _, it := range items {
			taxTotal = money.RoundCents(taxTotal + (it.Subtotal * (it.TaxPct / 100.0)))
		}
		total := money.RoundCents(subtotal + taxTotal)

		invID := strings.TrimSpace(in.InvoiceID)
		if invID == "" {
			invID = existing.InvoiceID
		}
		parentInv, err := s.repo.GetInvoiceByID(ctx, tc.TenantID, invID)
		if err != nil {
			return domain.AdjustmentNote{}, err
		}
		if parentInv == nil {
			return domain.AdjustmentNote{}, apperr.NotFound("La factura referenciada no existe")
		}

		updated := *existing
		updated.NoteKind = noteKind
		updated.InvoiceID = parentInv.ID
		updated.ReferencedCUFE = parentInv.CUFE
		updated.CustomerID = parentInv.CustomerID
		updated.CustomerName = customerName
		updated.CustomerNIT = customerNIT
		updated.ReasonCode = reasonCode
		updated.ReasonDescription = reasonDesc
		updated.RestockInventory = noteKind == domain.NoteKindCredit && in.RestockInventory
		updated.Items = items
		updated.Subtotal = subtotal
		updated.TaxTotal = taxTotal
		updated.Total = total
		updated.Actor = actorFromTenant(tc)

		if err := s.repo.SaveAdjustmentNote(ctx, tc.TenantID, "", updated); err != nil {
			return domain.AdjustmentNote{}, err
		}
		if strings.EqualFold(strings.TrimSpace(in.SaveMode), domain.SaveModeConfirm) {
			return s.ConfirmAdjustmentNote(ctx, updated.ID)
		}
		return updated, nil
	}

	updated := *existing
	updated.CustomerName = customerName
	updated.CustomerNIT = customerNIT
	updated.ReasonCode = reasonCode
	updated.ReasonDescription = reasonDesc
	updated.Actor = actorFromTenant(tc)

	if len(in.Items) > 0 {
		items, subtotal, err := s.normalizeAndPriceItems(ctx, in.Items, false)
		if err != nil {
			return domain.AdjustmentNote{}, err
		}
		taxTotal := 0.0
		for _, it := range items {
			taxTotal = money.RoundCents(taxTotal + (it.Subtotal * (it.TaxPct / 100.0)))
		}
		newTotal := money.RoundCents(subtotal + taxTotal)
		diff := money.RoundCents(newTotal - existing.Total)
		if math.Abs(diff) >= 0.01 {
			if parentInv, pErr := s.repo.GetInvoiceByID(ctx, tc.TenantID, existing.InvoiceID); pErr == nil && parentInv != nil {
				if existing.NoteKind == domain.NoteKindCredit {
					parentInv.CreditedTotal = math.Max(0, money.RoundCents(parentInv.CreditedTotal+diff))
				} else {
					parentInv.DebitedTotal = math.Max(0, money.RoundCents(parentInv.DebitedTotal+diff))
				}
				_ = s.repo.SaveInvoice(ctx, tc.TenantID, *parentInv, "")
			}
		}
		updated.Items = items
		updated.Subtotal = subtotal
		updated.TaxTotal = taxTotal
		updated.Total = newTotal
	}

	if err := s.repo.SaveAdjustmentNote(ctx, tc.TenantID, "", updated); err != nil {
		return domain.AdjustmentNote{}, err
	}
	rehydrated, err := s.repo.GetAdjustmentNoteByID(ctx, tc.TenantID, updated.ID)
	if err == nil && rehydrated != nil {
		return *rehydrated, nil
	}
	return updated, nil
}

func (s *Service) CreateQuote(ctx context.Context, in domain.CreateQuoteInput) (domain.Quote, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.Quote{}, err
	}
	if err := domain.CheckModule(ctx, "cotizaciones"); err != nil {
		return domain.Quote{}, err
	}
	if len(in.Items) == 0 {
		return domain.Quote{}, apperr.Validation("Debes agregar al menos un ítem a la cotización")
	}

	items, subtotal, err := s.normalizeAndPriceItems(ctx, in.Items, false)
	if err != nil {
		return domain.Quote{}, err
	}

	taxTotal := 0.0
	for _, it := range items {
		taxTotal = money.RoundCents(taxTotal + (it.Subtotal * (it.TaxPct / 100.0)))
	}

	customerID := strings.TrimSpace(in.CustomerID)
	customerName := strings.TrimSpace(in.CustomerName)
	customerNIT := strings.TrimSpace(in.CustomerNIT)
	if customerID != "" && s.customersPort != nil && domain.HasService(ctx, "ms-clientes") {
		if terms, termsErr := s.customersPort.ResolveCommercialTerms(ctx, customerID, ""); termsErr == nil {
			if strings.TrimSpace(terms.CustomerName) != "" {
				customerName = strings.TrimSpace(terms.CustomerName)
			}
			if strings.TrimSpace(terms.CustomerNIT) != "" {
				customerNIT = strings.TrimSpace(terms.CustomerNIT)
			}
		}
	}
	if customerName == "" {
		customerName = "Cliente Comercial"
	}

	validUntil := strings.TrimSpace(in.ValidUntil)
	if validUntil == "" {
		validUntil = time.Now().AddDate(0, 0, 15).Format("2006-01-02")
	}

	quoteID, err := s.repo.ReserveQuoteNumber(ctx, tc.TenantID)
	if err != nil {
		return domain.Quote{}, err
	}

	quote := domain.Quote{
		ID:           quoteID,
		CreatedAt:    time.Now().Format("2006-01-02 15:04"),
		CustomerID:   customerID,
		CustomerName: customerName,
		CustomerNIT:  customerNIT,
		ValidUntil:   validUntil,
		Items:        items,
		Subtotal:     subtotal,
		TaxTotal:     taxTotal,
		Total:        money.RoundCents(subtotal + taxTotal),
		Status:       "Vigente",
		Notes:        strings.TrimSpace(in.Notes),
	}

	if err := s.repo.CreateQuote(ctx, tc.TenantID, quote); err != nil {
		return domain.Quote{}, err
	}
	return quote, nil
}
