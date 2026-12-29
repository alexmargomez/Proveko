package application

import (
	"context"
	"ms-facturacion/internal/domain"
	"ms-facturacion/internal/platform/apperr"
	"ms-facturacion/internal/platform/money"
	"strings"
	"sync"
)

type Ports struct {
	Inventory   domain.InventoryPort
	Customers   domain.CustomersPort
	Workshop    domain.WorkshopPort
	Hospitality domain.HospitalityPort
	Gastro      domain.GastroPort
	Print       domain.PrintPort
}

type Service struct {
	repo            domain.Repository
	inventoryPort   domain.InventoryPort
	customersPort   domain.CustomersPort
	workshopPort    domain.WorkshopPort
	hospitalityPort domain.HospitalityPort
	gastroPort      domain.GastroPort
	printPort       domain.PrintPort
	idemStripes     [64]sync.Mutex
}

func NewService(repo domain.Repository, ports Ports) *Service {
	return &Service{
		repo:            repo,
		inventoryPort:   ports.Inventory,
		customersPort:   ports.Customers,
		workshopPort:    ports.Workshop,
		hospitalityPort: ports.Hospitality,
		gastroPort:      ports.Gastro,
		printPort:       ports.Print,
	}
}

func requireTenant(ctx context.Context) (domain.TenantScope, error) {
	tc := domain.ScopeFromContext(ctx)
	if strings.TrimSpace(tc.TenantID) == "" {
		return domain.TenantScope{}, apperr.Unauthorized("Contexto de empresa no disponible")
	}
	return tc, nil
}

func actorFromTenant(tc domain.TenantScope) string {
	actor := strings.TrimSpace(tc.Actor)
	if actor == "" {
		return "caja@empresa.co"
	}
	return actor
}

func (s *Service) GetPosState(ctx context.Context) (domain.PosState, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.PosState{}, err
	}

	nextInv, nextQuote, err := s.repo.PeekSequences(ctx, tc.TenantID)
	if err != nil {
		return domain.PosState{}, err
	}
	nextNC, nextND, err := s.repo.PeekNoteSequences(ctx, tc.TenantID)
	if err != nil {
		return domain.PosState{}, err
	}
	invoices, err := s.repo.ListInvoices(ctx, tc.TenantID)
	if err != nil {
		return domain.PosState{}, err
	}
	quotes, err := s.repo.ListQuotes(ctx, tc.TenantID)
	if err != nil {
		return domain.PosState{}, err
	}
	notes, err := s.repo.ListAdjustmentNotes(ctx, tc.TenantID)
	if err != nil {
		return domain.PosState{}, err
	}
	transmissions, err := s.repo.ListDianTransmissions(ctx, tc.TenantID)
	if err != nil {
		return domain.PosState{}, err
	}
	summary, err := s.repo.GetSummary(ctx, tc.TenantID)
	if err != nil {
		return domain.PosState{}, err
	}

	return domain.PosState{
		NextInvoiceNumber:    nextInv,
		NextQuoteNumber:      nextQuote,
		NextCreditNoteNumber: nextNC,
		NextDebitNoteNumber:  nextND,
		Invoices:             invoices,
		Quotes:               quotes,
		AdjustmentNotes:      notes,
		DianTransmissions:    transmissions,
		Summary:              summary,
	}, nil
}

func (s *Service) GetSummary(ctx context.Context) (domain.SalesSummary, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.SalesSummary{}, err
	}
	return s.repo.GetSummary(ctx, tc.TenantID)
}

type preparedInvoiceCalc struct {
	customerID      string
	contractID      string
	customerName    string
	customerNIT     string
	customerPhone   string
	customerAddress string
	discountPct     float64
	items           []domain.InvoiceItem
	subtotal        float64
	discountTotal   float64
	taxTotal        float64
	total           float64
	paymentMethod   string
	amountPaid      float64
	pendingBalance  float64
	status          string
	invoiceType     string
}

func (s *Service) prepareInvoiceCalculation(ctx context.Context, in domain.CreateInvoiceInput, preserveExplicitCustomer bool) (preparedInvoiceCalc, error) {
	if len(in.Items) == 0 {
		return preparedInvoiceCalc{}, apperr.Validation("Debes agregar al menos un producto o servicio para facturar")
	}

	normalizedItems, subtotal, err := s.normalizeAndPriceItems(ctx, in.Items, true)
	if err != nil {
		return preparedInvoiceCalc{}, err
	}

	customerID := strings.TrimSpace(in.CustomerID)
	contractID := strings.TrimSpace(in.ContractID)
	customerName := strings.TrimSpace(in.CustomerName)
	customerNIT := strings.TrimSpace(in.CustomerNIT)
	customerPhone := strings.TrimSpace(in.CustomerPhone)
	customerAddress := strings.TrimSpace(in.CustomerAddress)
	tariffDiscountPct := 0.0

	if (customerID != "" || contractID != "") && s.customersPort != nil && domain.HasService(ctx, "ms-clientes") {
		terms, err := s.customersPort.ResolveCommercialTerms(ctx, customerID, contractID)
		if err != nil {
			return preparedInvoiceCalc{}, err
		}
		if strings.TrimSpace(terms.CustomerID) != "" {
			customerID = strings.TrimSpace(terms.CustomerID)
		}
		if strings.TrimSpace(terms.CustomerName) != "" && (!preserveExplicitCustomer || customerName == "") {
			customerName = strings.TrimSpace(terms.CustomerName)
		}
		if strings.TrimSpace(terms.CustomerNIT) != "" && (!preserveExplicitCustomer || customerNIT == "") {
			customerNIT = strings.TrimSpace(terms.CustomerNIT)
		}
		if strings.TrimSpace(terms.CustomerPhone) != "" && (!preserveExplicitCustomer || customerPhone == "") {
			customerPhone = strings.TrimSpace(terms.CustomerPhone)
		}
		if strings.TrimSpace(terms.CustomerAddress) != "" && (!preserveExplicitCustomer || customerAddress == "") {
			customerAddress = strings.TrimSpace(terms.CustomerAddress)
		}
		if strings.TrimSpace(terms.ContractID) != "" && contractID == "" {
			contractID = strings.TrimSpace(terms.ContractID)
		}
		tariffDiscountPct = terms.DiscountPct
	}

	if customerName == "" {
		customerName = "Consumidor Final Mostrador"
	}
	if customerNIT == "" {
		customerNIT = "222222222222"
	}

	effectiveDiscountPct := 0.0
	if in.DiscountPct != nil {
		if !money.IsFinite(*in.DiscountPct) || *in.DiscountPct < 0 || *in.DiscountPct > 100 {
			return preparedInvoiceCalc{}, apperr.Validation("El porcentaje de descuento debe estar entre 0% y 100%")
		}
	}
	if domain.HasFeature(ctx, "", "descuento_linea") {
		if in.DiscountPct != nil {
			effectiveDiscountPct = money.RoundCents(*in.DiscountPct)
		} else if tariffDiscountPct > 0 && tariffDiscountPct <= 100 {
			effectiveDiscountPct = money.RoundCents(tariffDiscountPct)
		}
	}

	discountTotal := money.RoundCents(subtotal * effectiveDiscountPct / 100.0)
	discountRatio := 0.0
	if subtotal > 0 {
		discountRatio = discountTotal / subtotal
	}

	taxTotal := 0.0
	for _, it := range normalizedItems {
		lineBase := it.Subtotal * (1.0 - discountRatio)
		taxTotal = money.RoundCents(taxTotal + (lineBase * (it.TaxPct / 100.0)))
	}
	total := money.RoundCents(subtotal - discountTotal + taxTotal)

	paymentMethod := strings.TrimSpace(in.PaymentMethod)
	if paymentMethod == "" {
		paymentMethod = "Efectivo"
	}

	amountPaid := total
	if in.AmountPaid != nil {
		if !money.IsFinite(*in.AmountPaid) || *in.AmountPaid < 0 {
			return preparedInvoiceCalc{}, apperr.Validation("El valor pagado no puede ser negativo")
		}
		amountPaid = money.RoundCents(*in.AmountPaid)
	} else {
		lowerMethod := strings.ToLower(paymentMethod)
		if strings.Contains(lowerMethod, "crédito") || strings.Contains(lowerMethod, "credito") {
			amountPaid = 0
		}
	}

	if amountPaid < total-0.009 {
		if err := domain.CheckFeature(ctx, "", "pagos_mixtos_cxc"); err != nil {
			return preparedInvoiceCalc{}, err
		}
		if customerID == "" {
			return preparedInvoiceCalc{}, apperr.Validation("Debes identificar al cliente para emitir facturas a crédito o con saldo pendiente")
		}
	}

	if amountPaid > total {
		amountPaid = total
	}
	pendingBalance := money.RoundCents(total - amountPaid)
	if pendingBalance < 0.01 {
		pendingBalance = 0
		amountPaid = total
	}

	status := domain.StatusPagada
	if pendingBalance > 0 {
		status = domain.StatusPendienteCxC
	}

	probe := domain.Invoice{
		InvoiceType:      in.InvoiceType,
		DueDate:          strings.TrimSpace(in.DueDate),
		PurchaseOrderRef: strings.TrimSpace(in.PurchaseOrderRef),
		ContractID:       contractID,
		VehicleID:        strings.TrimSpace(in.VehicleID),
		Plate:            strings.TrimSpace(in.Plate),
		WorkshopMeta:     in.WorkshopMeta,
		LinkedRoomID:     strings.TrimSpace(in.LinkedRoomID),
		LinkedTableID:    strings.TrimSpace(in.LinkedTableID),
	}
	if probe.WorkshopMeta.WorkOrderID == "" {
		probe.WorkshopMeta.WorkOrderID = strings.TrimSpace(in.LinkedWorkOrderID)
	}

	return preparedInvoiceCalc{
		customerID:      customerID,
		contractID:      contractID,
		customerName:    customerName,
		customerNIT:     customerNIT,
		customerPhone:   customerPhone,
		customerAddress: customerAddress,
		discountPct:     effectiveDiscountPct,
		items:           normalizedItems,
		subtotal:        subtotal,
		discountTotal:   discountTotal,
		taxTotal:        taxTotal,
		total:           total,
		paymentMethod:   paymentMethod,
		amountPaid:      amountPaid,
		pendingBalance:  pendingBalance,
		status:          status,
		invoiceType:     domain.InferInvoiceType(probe),
	}, nil
}
