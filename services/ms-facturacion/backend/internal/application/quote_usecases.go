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

func (s *Service) CreateAdjustmentNote(ctx context.Context, in domain.CreateAdjustmentNoteInput) (domain.AdjustmentNote, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.AdjustmentNote{}, err
	}
	if err := domain.CheckModule(ctx, "notas_ajuste"); err != nil {
		return domain.AdjustmentNote{}, err
	}

	noteKind, err := normalizeNoteKind(in.NoteKind)
	if err != nil {
		return domain.AdjustmentNote{}, err
	}

	invoiceID := strings.TrimSpace(in.InvoiceID)
	if invoiceID == "" {
		return domain.AdjustmentNote{}, apperr.Validation("Debes seleccionar la factura de referencia para emitir la nota")
	}
	parentInv, err := s.repo.GetInvoiceByID(ctx, tc.TenantID, invoiceID)
	if err != nil {
		return domain.AdjustmentNote{}, err
	}
	if parentInv == nil {
		return domain.AdjustmentNote{}, apperr.NotFound("La factura referenciada " + invoiceID + " no existe")
	}
	if parentInv.DocStatus == domain.DocStatusBorrador {
		return domain.AdjustmentNote{}, apperr.Validation("No se pueden emitir notas sobre una factura en estado Borrador")
	}
	if parentInv.DocStatus == domain.DocStatusAnuladaNC {
		return domain.AdjustmentNote{}, apperr.Validation("La factura referenciada ya se encuentra anulada por Nota Crédito")
	}

	if len(in.Items) == 0 {
		return domain.AdjustmentNote{}, apperr.Validation("Debes incluir al menos un concepto o ítem en la nota")
	}
	items, subtotal, err := s.normalizeAndPriceItems(ctx, in.Items, false)
	if err != nil {
		return domain.AdjustmentNote{}, err
	}
	taxTotal := 0.0
	for _, it := range items {
		taxTotal = money.RoundCents(taxTotal + (it.Subtotal * (it.TaxPct / 100.0)))
	}
	total := money.RoundCents(subtotal + taxTotal)

	if noteKind == domain.NoteKindCredit {
		available := money.RoundCents(parentInv.Total + parentInv.DebitedTotal - parentInv.CreditedTotal)
		if total > available+0.05 {
			return domain.AdjustmentNote{}, apperr.Validation("El valor de la Nota Crédito supera el valor neto facturado disponible")
		}
	}

	saveMode := strings.ToUpper(strings.TrimSpace(in.SaveMode))
	if saveMode == "" {
		saveMode = domain.SaveModeConfirm
	}
	if saveMode != domain.SaveModeDraft && saveMode != domain.SaveModeConfirm {
		return domain.AdjustmentNote{}, apperr.Validation("El modo de guardado de la nota debe ser DRAFT o CONFIRM")
	}

	reasonCode := strings.TrimSpace(in.ReasonCode)
	if reasonCode == "" {
		reasonCode = "1"
	}
	reasonDesc := strings.TrimSpace(in.ReasonDescription)
	if reasonDesc == "" {
		reasonDesc = domain.DefaultReasonDescription(noteKind, reasonCode)
	}

	customerName := strings.TrimSpace(in.CustomerName)
	if customerName == "" {
		customerName = parentInv.CustomerName
	}
	customerNIT := strings.TrimSpace(in.CustomerNIT)
	if customerNIT == "" {
		customerNIT = parentInv.CustomerNIT
	}

	issueDate := time.Now().Format("2006-01-02 15:04")
	actor := actorFromTenant(tc)

	if saveMode == domain.SaveModeDraft {
		draftID, err := s.repo.ReserveDraftNoteNumber(ctx, tc.TenantID, noteKind)
		if err != nil {
			return domain.AdjustmentNote{}, err
		}
		note := domain.AdjustmentNote{
			ID:                draftID,
			Number:            draftID,
			NoteKind:          noteKind,
			InvoiceID:         parentInv.ID,
			ReferencedCUFE:    parentInv.CUFE,
			CustomerID:        parentInv.CustomerID,
			CustomerName:      customerName,
			CustomerNIT:       customerNIT,
			ReasonCode:        reasonCode,
			ReasonDescription: reasonDesc,
			RestockInventory:  noteKind == domain.NoteKindCredit && in.RestockInventory,
			DocStatus:         domain.DocStatusBorrador,
			DianStage:         domain.DianStageSinEnviar,
			Editable:          true,
			Items:             items,
			Subtotal:          subtotal,
			TaxTotal:          taxTotal,
			Total:             total,
			IssueDate:         issueDate,
			Actor:             actor,
		}
		if err := s.repo.SaveAdjustmentNote(ctx, tc.TenantID, "", note); err != nil {
			return domain.AdjustmentNote{}, err
		}
		return note, nil
	}

	baseNote := domain.AdjustmentNote{
		NoteKind:          noteKind,
		InvoiceID:         parentInv.ID,
		ReferencedCUFE:    parentInv.CUFE,
		CustomerID:        parentInv.CustomerID,
		CustomerName:      customerName,
		CustomerNIT:       customerNIT,
		ReasonCode:        reasonCode,
		ReasonDescription: reasonDesc,
		RestockInventory:  noteKind == domain.NoteKindCredit && in.RestockInventory,
		Items:             items,
		Subtotal:          subtotal,
		TaxTotal:          taxTotal,
		Total:             total,
		IssueDate:         issueDate,
		Actor:             actor,
	}
	return s.applyNoteConfirmation(ctx, tc, parentInv, "", baseNote)
}

func (s *Service) applyNoteConfirmation(
	ctx context.Context,
	tc domain.TenantScope,
	parentInv *domain.Invoice,
	oldDraftID string,
	note domain.AdjustmentNote,
) (domain.AdjustmentNote, error) {
	actor := actorFromTenant(tc)
	var officialID string
	var err error
	if note.NoteKind == domain.NoteKindDebit {
		officialID, err = s.repo.ReserveDebitNoteNumber(ctx, tc.TenantID)
	} else {
		officialID, err = s.repo.ReserveCreditNoteNumber(ctx, tc.TenantID)
	}
	if err != nil {
		return domain.AdjustmentNote{}, err
	}

	note.ID = officialID
	note.Number = officialID
	note.DocStatus = domain.DocStatusConfirmada
	note.DianStage = domain.DianStageSinEnviar
	note.Editable = true
	if note.ReferencedCUFE == "" {
		note.ReferencedCUFE = parentInv.CUFE
	}

	sagaKey := money.NewID("note")
	if note.NoteKind == domain.NoteKindCredit {
		if note.RestockInventory && s.inventoryPort != nil && domain.HasService(ctx, "ms-inventario") {
			restockItems := make([]domain.StockMovementItem, 0, len(note.Items))
			for _, it := range note.Items {
				if it.ProductID != "" {
					restockItems = append(restockItems, domain.StockMovementItem{
						ProductID:    it.ProductID,
						Quantity:     it.Quantity,
						UnitCost:     0,
						MovementType: "REINGRESO NOTA CREDITO",
						ReferenceDoc: note.ID,
						Actor:        actor,
					})
				}
			}
			if len(restockItems) > 0 {
				if err := s.inventoryPort.RestockItems(ctx, sagaKey+":nc-restock", restockItems); err != nil {
					return domain.AdjustmentNote{}, err
				}
			}
		}

		debtReduction := 0.0
		if parentInv.PendingBalance > 0 {
			debtReduction = math.Min(parentInv.PendingBalance, note.Total)
			parentInv.PendingBalance = money.RoundCents(parentInv.PendingBalance - debtReduction)
		}
		contractDelta := 0.0
		if parentInv.ContractID != "" {
			contractDelta = -note.Total
		}
		if parentInv.CustomerID != "" && (debtReduction > 0 || contractDelta != 0) && s.customersPort != nil && domain.HasService(ctx, "ms-clientes") {
			if err := s.customersPort.ApplyReceivableDelta(ctx, domain.ReceivableDeltaInput{
				IdempotencyKey:        sagaKey + ":nc-cxc",
				CustomerID:            parentInv.CustomerID,
				ContractID:            parentInv.ContractID,
				InvoiceID:             note.ID,
				InvoiceNumber:         note.Number,
				IssueDate:             note.IssueDate,
				InvoiceTotal:          -note.Total,
				DebtDelta:             -debtReduction,
				ContractConsumedDelta: contractDelta,
			}); err != nil {
				return domain.AdjustmentNote{}, err
			}
		}

		parentInv.CreditedTotal = money.RoundCents(parentInv.CreditedTotal + note.Total)
		if note.ReasonCode == "2" || parentInv.CreditedTotal >= parentInv.Total-0.01 {
			parentInv.DocStatus = domain.DocStatusAnuladaNC
			parentInv.Status = domain.StatusAnuladaNC
			parentInv.PendingBalance = 0
		} else if parentInv.PendingBalance <= 0.009 {
			parentInv.PendingBalance = 0
			parentInv.Status = domain.StatusPagada
		}
		if err := s.repo.SaveInvoice(ctx, tc.TenantID, *parentInv, ""); err != nil {
			return domain.AdjustmentNote{}, err
		}
	} else {
		parentInv.DebitedTotal = money.RoundCents(parentInv.DebitedTotal + note.Total)
		if parentInv.CustomerID != "" {
			parentInv.PendingBalance = money.RoundCents(parentInv.PendingBalance + note.Total)
			if parentInv.DocStatus != domain.DocStatusAnuladaNC && parentInv.PendingBalance > 0 {
				parentInv.Status = domain.StatusPendienteCxC
			}
			if s.customersPort != nil && domain.HasService(ctx, "ms-clientes") {
				contractDelta := 0.0
				if parentInv.ContractID != "" {
					contractDelta = note.Total
				}
				if err := s.customersPort.ApplyReceivableDelta(ctx, domain.ReceivableDeltaInput{
					IdempotencyKey:        sagaKey + ":nd-cxc",
					CustomerID:            parentInv.CustomerID,
					ContractID:            parentInv.ContractID,
					InvoiceID:             note.ID,
					InvoiceNumber:         note.Number,
					IssueDate:             note.IssueDate,
					InvoiceTotal:          note.Total,
					DebtDelta:             note.Total,
					ContractConsumedDelta: contractDelta,
				}); err != nil {
					return domain.AdjustmentNote{}, err
				}
			}
		}
		if err := s.repo.SaveInvoice(ctx, tc.TenantID, *parentInv, ""); err != nil {
			return domain.AdjustmentNote{}, err
		}
	}

	if err := s.repo.SaveAdjustmentNote(ctx, tc.TenantID, oldDraftID, note); err != nil {
		return domain.AdjustmentNote{}, err
	}

	docKind := domain.DocumentKindForNoteKind(note.NoteKind)
	_ = s.repo.UpsertDianTransmission(ctx, tc.TenantID, domain.DianTransmission{
		DocumentKind:   docKind,
		DocumentID:     note.ID,
		DianStage:      domain.DianStageSinEnviar,
		ReferencedCUFE: note.ReferencedCUFE,
		Environment:    "PRODUCCION",
		Attempts:       0,
	})

	hydrated, err := s.repo.GetAdjustmentNoteByID(ctx, tc.TenantID, note.ID)
	if err == nil && hydrated != nil {
		return *hydrated, nil
	}
	return note, nil
}

func (s *Service) ConfirmAdjustmentNote(ctx context.Context, noteID string) (domain.AdjustmentNote, error) {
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
	if existing.DocStatus == domain.DocStatusConfirmada {
		return domain.AdjustmentNote{}, apperr.Conflict("La nota ya se encuentra confirmada")
	}
	if existing.DocStatus != domain.DocStatusBorrador {
		return domain.AdjustmentNote{}, apperr.Validation("Solo se pueden confirmar notas en estado Borrador")
	}

	parentInv, err := s.repo.GetInvoiceByID(ctx, tc.TenantID, existing.InvoiceID)
	if err != nil {
		return domain.AdjustmentNote{}, err
	}
	if parentInv == nil {
		return domain.AdjustmentNote{}, apperr.NotFound("La factura referenciada no existe")
	}
	if parentInv.DocStatus != domain.DocStatusConfirmada {
		return domain.AdjustmentNote{}, apperr.Validation("La factura referenciada debe estar confirmada y activa")
	}

	if existing.NoteKind == domain.NoteKindCredit {
		available := money.RoundCents(parentInv.Total + parentInv.DebitedTotal - parentInv.CreditedTotal)
		if existing.Total > available+0.05 {
			return domain.AdjustmentNote{}, apperr.Validation("El valor de la Nota Crédito supera el valor disponible de la factura")
		}
	}

	existing.IssueDate = time.Now().Format("2006-01-02 15:04")
	return s.applyNoteConfirmation(ctx, tc, parentInv, existing.ID, *existing)
}
