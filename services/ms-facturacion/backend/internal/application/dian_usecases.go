package application

import (
	"context"
	"math"
	"ms-facturacion/internal/domain"
	"ms-facturacion/internal/modules/facturas_taller"
	"ms-facturacion/internal/platform/apperr"
	"ms-facturacion/internal/platform/money"
	"strings"
	"time"
)

func (s *Service) ConfirmInvoice(ctx context.Context, invoiceID string, renderPrint bool) (domain.CreateInvoiceResult, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.CreateInvoiceResult{}, err
	}
	if err := domain.CheckModule(ctx, "pos_mostrador"); err != nil {
		return domain.CreateInvoiceResult{}, err
	}

	existing, err := s.repo.GetInvoiceByID(ctx, tc.TenantID, invoiceID)
	if err != nil {
		return domain.CreateInvoiceResult{}, err
	}
	if existing == nil {
		return domain.CreateInvoiceResult{}, apperr.NotFound("La factura solicitada no existe")
	}
	if existing.DocStatus == domain.DocStatusConfirmada {
		return domain.CreateInvoiceResult{}, apperr.Conflict("La factura ya se encuentra confirmada comercialmente")
	}
	if existing.DocStatus != domain.DocStatusBorrador {
		return domain.CreateInvoiceResult{}, apperr.Validation("Solo se pueden confirmar facturas que estén en estado Borrador")
	}

	var amountPaidPtr *float64
	if existing.PendingBalance > 0 {
		paid := existing.AmountPaid
		amountPaidPtr = &paid
	}
	discPct := existing.DiscountPct

	in := domain.CreateInvoiceInput{
		SaveMode:          domain.SaveModeConfirm,
		InvoiceType:       existing.InvoiceType,
		DueDate:           existing.DueDate,
		PurchaseOrderRef:  existing.PurchaseOrderRef,
		CustomerID:        existing.CustomerID,
		CustomerName:      existing.CustomerName,
		CustomerNIT:       existing.CustomerNIT,
		CustomerPhone:     existing.CustomerPhone,
		CustomerAddress:   existing.CustomerAddress,
		ContractID:        existing.ContractID,
		DiscountPct:       &discPct,
		VehicleID:         existing.VehicleID,
		Plate:             existing.Plate,
		MechanicID:        existing.MechanicID,
		MechanicName:      existing.MechanicName,
		WorkshopMeta:      existing.WorkshopMeta,
		LinkedWorkOrderID: existing.WorkshopMeta.WorkOrderID,
		LinkedRoomID:      existing.LinkedRoomID,
		LinkedTableID:     existing.LinkedTableID,
		LayoutVariant:     existing.LayoutVariant,
		Items:             existing.Items,
		PaymentMethod:     existing.PaymentMethod,
		AmountPaid:        amountPaidPtr,
		Notes:             existing.Notes,
		RenderPrint:       renderPrint,
	}

	calc, err := s.prepareInvoiceCalculation(ctx, in, true)
	if err != nil {
		return domain.CreateInvoiceResult{}, err
	}

	issueDate := time.Now().Format("2006-01-02 15:04")
	return s.executeCommercialConfirmation(ctx, tc, calc, in, existing.ID, issueDate, "", false)
}

func (s *Service) UpdateInvoice(ctx context.Context, invoiceID string, in domain.UpdateInvoiceInput) (domain.CreateInvoiceResult, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.CreateInvoiceResult{}, err
	}
	if err := domain.CheckModule(ctx, "pos_mostrador"); err != nil {
		return domain.CreateInvoiceResult{}, err
	}

	existing, err := s.repo.GetInvoiceByID(ctx, tc.TenantID, invoiceID)
	if err != nil {
		return domain.CreateInvoiceResult{}, err
	}
	if existing == nil {
		return domain.CreateInvoiceResult{}, apperr.NotFound("La factura solicitada no existe")
	}
	if existing.DocStatus == domain.DocStatusAnuladaNC {
		return domain.CreateInvoiceResult{}, apperr.Validation("No se puede editar una factura anulada por Nota Crédito")
	}
	if existing.DianStage == domain.DianStageEnviada || existing.DianStage == domain.DianStageAceptada {
		return domain.CreateInvoiceResult{}, apperr.Validation("No se puede editar una factura ya enviada o aceptada por la DIAN; emite una Nota Crédito o Nota Débito")
	}

	preserveExplicit := strings.TrimSpace(in.CustomerID) == existing.CustomerID
	calc, err := s.prepareInvoiceCalculation(ctx, in, preserveExplicit)
	if err != nil {
		return domain.CreateInvoiceResult{}, err
	}
	actor := actorFromTenant(tc)

	if existing.DocStatus == domain.DocStatusBorrador {
		updated := domain.Invoice{
			ID:               existing.ID,
			Number:           existing.Number,
			InvoiceType:      calc.invoiceType,
			DocStatus:        domain.DocStatusBorrador,
			IssueDate:        existing.IssueDate,
			Date:             existing.Date,
			DueDate:          strings.TrimSpace(in.DueDate),
			PurchaseOrderRef: strings.TrimSpace(in.PurchaseOrderRef),
			CustomerID:       calc.customerID,
			CustomerName:     calc.customerName,
			CustomerNIT:      calc.customerNIT,
			CustomerPhone:    calc.customerPhone,
			CustomerAddress:  calc.customerAddress,
			ContractID:       calc.contractID,
			DiscountPct:      calc.discountPct,
			LinkedRoomID:     strings.TrimSpace(in.LinkedRoomID),
			LinkedTableID:    strings.TrimSpace(in.LinkedTableID),
			LayoutVariant:    strings.TrimSpace(in.LayoutVariant),
			DianStage:        domain.DianStageSinEnviar,
			Editable:         true,
			Items:            calc.items,
			Subtotal:         calc.subtotal,
			DiscountTotal:    calc.discountTotal,
			TaxTotal:         calc.taxTotal,
			Total:            calc.total,
			PaymentMethod:    calc.paymentMethod,
			AmountPaid:       calc.amountPaid,
			PendingBalance:   calc.pendingBalance,
			Status:           domain.StatusBorrador,
			Notes:            strings.TrimSpace(in.Notes),
			Actor:            actor,
		}
		_ = facturas_taller.Apply(ctx, &updated, facturas_taller.Input{
			VehicleID:         in.VehicleID,
			Plate:             in.Plate,
			MechanicID:        in.MechanicID,
			MechanicName:      in.MechanicName,
			LinkedWorkOrderID: in.LinkedWorkOrderID,
			WorkshopMeta:      in.WorkshopMeta,
		})
		updated.InvoiceType = domain.InferInvoiceType(updated)

		if err := s.repo.SaveInvoice(ctx, tc.TenantID, updated, ""); err != nil {
			return domain.CreateInvoiceResult{}, err
		}

		if strings.EqualFold(strings.TrimSpace(in.SaveMode), domain.SaveModeConfirm) {
			return s.ConfirmInvoice(ctx, updated.ID, in.RenderPrint)
		}
		return domain.CreateInvoiceResult{Invoice: updated}, nil
	}

	updKey := money.NewID("upd")
	if !sameProductQuantities(existing.Items, calc.items) && s.inventoryPort != nil && domain.HasService(ctx, "ms-inventario") {
		restockList := make([]domain.StockMovementItem, 0, len(existing.Items))
		for _, it := range existing.Items {
			if it.ProductID != "" {
				restockList = append(restockList, domain.StockMovementItem{
					ProductID:    it.ProductID,
					Quantity:     it.Quantity,
					MovementType: "REVERSO EDICION FACTURA",
					ReferenceDoc: existing.ID,
					Actor:        actor,
				})
			}
		}
		deductList := make([]domain.StockMovementItem, 0, len(calc.items))
		for _, it := range calc.items {
			if it.ProductID != "" {
				deductList = append(deductList, domain.StockMovementItem{
					ProductID:    it.ProductID,
					Quantity:     it.Quantity,
					MovementType: "SALIDA VENTA",
					ReferenceDoc: existing.ID,
					Actor:        actor,
				})
			}
		}

		if len(restockList) > 0 {
			if err := s.inventoryPort.RestockItems(ctx, updKey+":restock", restockList); err != nil {
				return domain.CreateInvoiceResult{}, err
			}
		}
		if len(deductList) > 0 {
			if err := s.inventoryPort.DeductStock(ctx, updKey+":deduct", deductList); err != nil {
				if len(restockList) > 0 {
					revertOld := make([]domain.StockMovementItem, 0, len(restockList))
					for _, ri := range restockList {
						ri.MovementType = "SALIDA VENTA"
						revertOld = append(revertOld, ri)
					}
					_ = s.inventoryPort.DeductStock(ctx, updKey+":revert-old", revertOld)
				}
				return domain.CreateInvoiceResult{}, err
			}
		}
	}

	if s.customersPort != nil && domain.HasService(ctx, "ms-clientes") {
		oldConsumed := 0.0
		if existing.ContractID != "" {
			oldConsumed = existing.Total
		}
		newConsumed := 0.0
		if calc.contractID != "" {
			newConsumed = calc.total
		}

		if existing.CustomerID == calc.customerID && existing.ContractID == calc.contractID {
			debtDiff := money.RoundCents(calc.pendingBalance - existing.PendingBalance)
			consumedDiff := money.RoundCents(newConsumed - oldConsumed)
			if (math.Abs(debtDiff) >= 0.01 || math.Abs(consumedDiff) >= 0.01) && calc.customerID != "" {
				if err := s.customersPort.ApplyReceivableDelta(ctx, domain.ReceivableDeltaInput{
					IdempotencyKey:        updKey + ":cxc-diff",
					CustomerID:            calc.customerID,
					ContractID:            calc.contractID,
					InvoiceID:             existing.ID,
					InvoiceNumber:         existing.Number,
					IssueDate:             existing.IssueDate,
					InvoiceTotal:          calc.total,
					DebtDelta:             debtDiff,
					ContractConsumedDelta: consumedDiff,
				}); err != nil {
					return domain.CreateInvoiceResult{}, err
				}
			}
		} else {
			if (existing.PendingBalance > 0 || existing.ContractID != "") && existing.CustomerID != "" {
				if err := s.customersPort.ApplyReceivableDelta(ctx, domain.ReceivableDeltaInput{
					IdempotencyKey:        updKey + ":cxc-rev",
					CustomerID:            existing.CustomerID,
					ContractID:            existing.ContractID,
					InvoiceID:             existing.ID,
					InvoiceNumber:         existing.Number,
					IssueDate:             existing.IssueDate,
					InvoiceTotal:          existing.Total,
					DebtDelta:             -existing.PendingBalance,
					ContractConsumedDelta: -oldConsumed,
				}); err != nil {
					return domain.CreateInvoiceResult{}, err
				}
			}
			if (calc.pendingBalance > 0 || calc.contractID != "") && calc.customerID != "" {
				if err := s.customersPort.ApplyReceivableDelta(ctx, domain.ReceivableDeltaInput{
					IdempotencyKey:        updKey + ":cxc-new",
					CustomerID:            calc.customerID,
					ContractID:            calc.contractID,
					InvoiceID:             existing.ID,
					InvoiceNumber:         existing.Number,
					IssueDate:             existing.IssueDate,
					InvoiceTotal:          calc.total,
					DebtDelta:             calc.pendingBalance,
					ContractConsumedDelta: newConsumed,
				}); err != nil {
					return domain.CreateInvoiceResult{}, err
				}
			}
		}
	}

	updated := domain.Invoice{
		ID:               existing.ID,
		Number:           existing.Number,
		InvoiceType:      calc.invoiceType,
		DocStatus:        domain.DocStatusConfirmada,
		IssueDate:        existing.IssueDate,
		Date:             existing.Date,
		DueDate:          strings.TrimSpace(in.DueDate),
		PurchaseOrderRef: strings.TrimSpace(in.PurchaseOrderRef),
		CustomerID:       calc.customerID,
		CustomerName:     calc.customerName,
		CustomerNIT:      calc.customerNIT,
		CustomerPhone:    calc.customerPhone,
		CustomerAddress:  calc.customerAddress,
		ContractID:       calc.contractID,
		DiscountPct:      calc.discountPct,
		LinkedRoomID:     strings.TrimSpace(in.LinkedRoomID),
		LinkedTableID:    strings.TrimSpace(in.LinkedTableID),
		LayoutVariant:    strings.TrimSpace(in.LayoutVariant),
		CUFE:             "",
		DianStatus:       existing.DianStatus,
		DianStage:        existing.DianStage,
		Editable:         true,
		Items:            calc.items,
		Subtotal:         calc.subtotal,
		DiscountTotal:    calc.discountTotal,
		TaxTotal:         calc.taxTotal,
		Total:            calc.total,
		CreditedTotal:    existing.CreditedTotal,
		DebitedTotal:     existing.DebitedTotal,
		PaymentMethod:    calc.paymentMethod,
		AmountPaid:       calc.amountPaid,
		PendingBalance:   calc.pendingBalance,
		Status:           calc.status,
		Notes:            strings.TrimSpace(in.Notes),
		Actor:            actor,
	}
	_ = facturas_taller.Apply(ctx, &updated, facturas_taller.Input{
		VehicleID:         in.VehicleID,
		Plate:             in.Plate,
		MechanicID:        in.MechanicID,
		MechanicName:      in.MechanicName,
		LinkedWorkOrderID: in.LinkedWorkOrderID,
		WorkshopMeta:      in.WorkshopMeta,
	})
	updated.InvoiceType = domain.InferInvoiceType(updated)

	if err := s.repo.SaveInvoice(ctx, tc.TenantID, updated, ""); err != nil {
		return domain.CreateInvoiceResult{}, err
	}

	rehydrated, err := s.repo.GetInvoiceByID(ctx, tc.TenantID, updated.ID)
	if err == nil && rehydrated != nil {
		updated = *rehydrated
	}

	printHTML := ""
	if in.RenderPrint && s.printPort != nil && domain.HasService(ctx, "ms-impresiones") {
		if rendered, renderErr := s.printPort.RenderInvoice(ctx, updated); renderErr == nil {
			printHTML = rendered
		}
	}

	return domain.CreateInvoiceResult{
		Invoice:   updated,
		PrintHTML: printHTML,
	}, nil
}

func normalizeDianDocKind(raw string) (string, error) {
	k := strings.ToUpper(strings.TrimSpace(raw))
	switch k {
	case "", domain.DocKindInvoice:
		return domain.DocKindInvoice, nil
	case domain.DocKindCreditNote, "CREDIT":
		return domain.DocKindCreditNote, nil
	case domain.DocKindDebitNote, "DEBIT":
		return domain.DocKindDebitNote, nil
	default:
		return "", apperr.Validation("El tipo de documento DIAN debe ser INVOICE, CREDIT_NOTE o DEBIT_NOTE")
	}
}
