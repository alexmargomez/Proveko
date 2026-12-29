package application

import (
	"context"
	"fmt"
	"ms-facturacion/internal/domain"
	"ms-facturacion/internal/modules/facturacion_dian"
	"ms-facturacion/internal/modules/facturas_taller"
	"ms-facturacion/internal/platform/apperr"
	"ms-facturacion/internal/platform/money"
	"strings"
	"time"
)

func (s *Service) CreateInvoice(ctx context.Context, in domain.CreateInvoiceInput) (domain.CreateInvoiceResult, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.CreateInvoiceResult{}, err
	}
	if err := domain.CheckModule(ctx, "pos_mostrador"); err != nil {
		return domain.CreateInvoiceResult{}, err
	}

	idemKey := strings.TrimSpace(tc.IdempotencyKey)
	if idemKey != "" {
		stripeIdx := hashStripeIndex(tc.TenantID, idemKey, len(s.idemStripes))
		s.idemStripes[stripeIdx].Lock()
		defer s.idemStripes[stripeIdx].Unlock()

		existing, err := s.repo.FindInvoiceByIdempotencyKey(ctx, tc.TenantID, idemKey)
		if err != nil {
			return domain.CreateInvoiceResult{}, err
		}
		if existing != nil {
			printHTML := ""
			if in.RenderPrint && s.printPort != nil && domain.HasService(ctx, "ms-impresiones") {
				if rendered, renderErr := s.printPort.RenderInvoice(ctx, *existing); renderErr == nil {
					printHTML = rendered
				}
			}
			return domain.CreateInvoiceResult{
				Invoice:   *existing,
				PrintHTML: printHTML,
				Replayed:  true,
			}, nil
		}
	}

	calc, err := s.prepareInvoiceCalculation(ctx, in, false)
	if err != nil {
		return domain.CreateInvoiceResult{}, err
	}

	saveMode := strings.ToUpper(strings.TrimSpace(in.SaveMode))
	if saveMode != "" && saveMode != domain.SaveModeDraft && saveMode != domain.SaveModeConfirm {
		return domain.CreateInvoiceResult{}, apperr.Validation("El modo de guardado debe ser DRAFT o CONFIRM")
	}

	issueDate := time.Now().Format("2006-01-02 15:04")
	actor := actorFromTenant(tc)

	if saveMode == domain.SaveModeDraft {
		draftID, err := s.repo.ReserveDraftInvoiceNumber(ctx, tc.TenantID)
		if err != nil {
			return domain.CreateInvoiceResult{}, err
		}
		inv := domain.Invoice{
			ID:               draftID,
			Number:           draftID,
			InvoiceType:      calc.invoiceType,
			DocStatus:        domain.DocStatusBorrador,
			IssueDate:        issueDate,
			Date:             issueDate,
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
		_ = facturas_taller.Apply(ctx, &inv, facturas_taller.Input{
			VehicleID:         in.VehicleID,
			Plate:             in.Plate,
			MechanicID:        in.MechanicID,
			MechanicName:      in.MechanicName,
			LinkedWorkOrderID: in.LinkedWorkOrderID,
			WorkshopMeta:      in.WorkshopMeta,
		})
		inv.InvoiceType = domain.InferInvoiceType(inv)

		if err := s.repo.SaveInvoice(ctx, tc.TenantID, inv, idemKey); err != nil {
			return domain.CreateInvoiceResult{}, err
		}
		return domain.CreateInvoiceResult{
			Invoice:   inv,
			PrintHTML: "",
			Replayed:  false,
		}, nil
	}

	return s.executeCommercialConfirmation(ctx, tc, calc, in, "", issueDate, idemKey, saveMode == "")
}

func (s *Service) executeCommercialConfirmation(
	ctx context.Context,
	tc domain.TenantScope,
	calc preparedInvoiceCalc,
	in domain.CreateInvoiceInput,
	oldDraftID string,
	issueDate string,
	idemKey string,
	legacyAutoDian bool,
) (domain.CreateInvoiceResult, error) {
	actor := actorFromTenant(tc)
	idemBase := strings.TrimSpace(idemKey)
	if idemBase == "" {
		idemBase = money.NewID("saga")
	}

	stockItems := make([]domain.StockMovementItem, 0, len(calc.items))
	for _, it := range calc.items {
		if it.ProductID != "" {
			stockItems = append(stockItems, domain.StockMovementItem{
				ProductID:    it.ProductID,
				Quantity:     it.Quantity,
				MovementType: "SALIDA VENTA",
				ReferenceDoc: idemBase,
				Actor:        actor,
			})
		}
	}

	stockDeducted := false
	if len(stockItems) > 0 && s.inventoryPort != nil && domain.HasService(ctx, "ms-inventario") {
		if err := s.inventoryPort.DeductStock(ctx, idemBase+":deduct", stockItems); err != nil {
			return domain.CreateInvoiceResult{}, err
		}
		stockDeducted = true
	}

	compensateStock := func(cause error) error {
		if !stockDeducted {
			return cause
		}
		reverseItems := make([]domain.StockMovementItem, 0, len(stockItems))
		for _, si := range stockItems {
			reverseItems = append(reverseItems, domain.StockMovementItem{
				ProductID:    si.ProductID,
				Quantity:     si.Quantity,
				UnitCost:     0,
				WarehouseID:  si.WarehouseID,
				MovementType: "REVERSO SAGA",
				ReferenceDoc: idemBase,
				Actor:        actor,
			})
		}
		compCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
		defer cancel()
		if compErr := s.inventoryPort.RestockItems(compCtx, idemBase+":comp-stock", reverseItems); compErr != nil {
			return apperr.Wrap(
				apperr.KindInternal,
				fmt.Sprintf("%s (falló compensación de inventario: %v)", cause.Error(), compErr),
				cause,
			)
		}
		return cause
	}

	receivableApplied := false
	contractConsumedDelta := 0.0
	if calc.contractID != "" {
		contractConsumedDelta = calc.total
	}
	if (calc.pendingBalance > 0 || calc.contractID != "") && s.customersPort != nil && domain.HasService(ctx, "ms-clientes") {
		if err := s.customersPort.ApplyReceivableDelta(ctx, domain.ReceivableDeltaInput{
			IdempotencyKey:        idemBase + ":cxc",
			CustomerID:            calc.customerID,
			ContractID:            calc.contractID,
			InvoiceID:             idemBase,
			InvoiceNumber:         idemBase,
			IssueDate:             issueDate,
			InvoiceTotal:          calc.total,
			DebtDelta:             calc.pendingBalance,
			ContractConsumedDelta: contractConsumedDelta,
		}); err != nil {
			return domain.CreateInvoiceResult{}, compensateStock(err)
		}
		receivableApplied = true
	}

	compensateReceivableAndStock := func(cause error) error {
		currentErr := cause
		if receivableApplied {
			compCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
			compErr := s.customersPort.ApplyReceivableDelta(compCtx, domain.ReceivableDeltaInput{
				IdempotencyKey:        idemBase + ":comp-cxc",
				CustomerID:            calc.customerID,
				ContractID:            calc.contractID,
				InvoiceID:             idemBase,
				InvoiceNumber:         idemBase,
				IssueDate:             issueDate,
				InvoiceTotal:          calc.total,
				DebtDelta:             -calc.pendingBalance,
				ContractConsumedDelta: -contractConsumedDelta,
			})
			cancel()
			if compErr != nil {
				currentErr = apperr.Wrap(
					apperr.KindInternal,
					fmt.Sprintf("%s (falló compensación de cartera: %v)", currentErr.Error(), compErr),
					currentErr,
				)
			}
		}
		return compensateStock(currentErr)
	}

	invNumber, err := s.repo.ReserveInvoiceNumber(ctx, tc.TenantID)
	if err != nil {
		return domain.CreateInvoiceResult{}, compensateReceivableAndStock(err)
	}

	inv := domain.Invoice{
		ID:               invNumber,
		Number:           invNumber,
		InvoiceType:      calc.invoiceType,
		DocStatus:        domain.DocStatusConfirmada,
		IssueDate:        issueDate,
		Date:             issueDate,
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
		Status:           calc.status,
		Notes:            strings.TrimSpace(in.Notes),
		Actor:            actor,
	}

	tallerRes := facturas_taller.Apply(ctx, &inv, facturas_taller.Input{
		VehicleID:         in.VehicleID,
		Plate:             in.Plate,
		MechanicID:        in.MechanicID,
		MechanicName:      in.MechanicName,
		LinkedWorkOrderID: in.LinkedWorkOrderID,
		WorkshopMeta:      in.WorkshopMeta,
	})
	inv.InvoiceType = domain.InferInvoiceType(inv)

	var dianTx *domain.DianTransmission
	if legacyAutoDian {
		facturacion_dian.Apply(ctx, &inv)
		if strings.TrimSpace(inv.CUFE) != "" {
			dianTx = &domain.DianTransmission{
				DocumentKind: domain.DocKindInvoice,
				DocumentID:   inv.ID,
				DianStage:    domain.DianStageAceptada,
				CUFEOrCUDE:   inv.CUFE,
				TrackID:      "TRK-AUTO-" + strings.ReplaceAll(inv.ID, "-", ""),
				Environment:  "PRODUCCION",
				SentAt:       issueDate,
				RespondedAt:  issueDate,
				Attempts:     1,
			}
		}
	} else {
		inv.CUFE = ""
		inv.DianStatus = ""
		inv.DianStage = domain.DianStageSinEnviar
		inv.Editable = true
		dianTx = &domain.DianTransmission{
			DocumentKind: domain.DocKindInvoice,
			DocumentID:   inv.ID,
			DianStage:    domain.DianStageSinEnviar,
			Environment:  "PRODUCCION",
			Attempts:     0,
		}
	}

	if (tallerRes.ShouldNotifyOrder || tallerRes.ShouldPayCommission) && s.workshopPort != nil && domain.HasService(ctx, "ms-taller") {
		mechID := ""
		laborGross := 0.0
		if tallerRes.ShouldPayCommission {
			mechID = inv.MechanicID
			laborGross = tallerRes.LaborGross
		}
		mechName, err := s.workshopPort.RegisterInvoicedOrder(ctx, tallerRes.WorkOrderID, mechID, laborGross, inv.ID)
		if err != nil {
			return domain.CreateInvoiceResult{}, compensateReceivableAndStock(err)
		}
		if strings.TrimSpace(mechName) != "" && inv.MechanicID != "" {
			inv.MechanicName = strings.TrimSpace(mechName)
		}
	}

	if inv.LinkedRoomID != "" && s.hospitalityPort != nil && domain.HasService(ctx, "ms-hoteleria") {
		if err := s.hospitalityPort.CompleteRoomCheckout(ctx, inv.LinkedRoomID, inv.ID); err != nil {
			return domain.CreateInvoiceResult{}, compensateReceivableAndStock(err)
		}
	}

	if inv.LinkedTableID != "" && s.gastroPort != nil && domain.HasService(ctx, "ms-comandas") {
		if err := s.gastroPort.ClearInvoicedTable(ctx, inv.LinkedTableID, inv.ID); err != nil {
			return domain.CreateInvoiceResult{}, compensateReceivableAndStock(err)
		}
	}

	if oldDraftID != "" {
		if err := s.repo.ReplaceInvoice(ctx, tc.TenantID, oldDraftID, inv); err != nil {
			return domain.CreateInvoiceResult{}, compensateReceivableAndStock(err)
		}
	} else {
		if err := s.repo.SaveInvoice(ctx, tc.TenantID, inv, idemKey); err != nil {
			return domain.CreateInvoiceResult{}, compensateReceivableAndStock(err)
		}
	}

	if dianTx != nil {
		_ = s.repo.UpsertDianTransmission(ctx, tc.TenantID, *dianTx)
	}

	printHTML := ""
	if in.RenderPrint && s.printPort != nil && domain.HasService(ctx, "ms-impresiones") {
		if rendered, renderErr := s.printPort.RenderInvoice(ctx, inv); renderErr == nil {
			printHTML = rendered
		}
	}

	return domain.CreateInvoiceResult{
		Invoice:   inv,
		PrintHTML: printHTML,
		Replayed:  false,
	}, nil
}
