package domain

import (
	"strings"
)

const (
	ItemTypeProducto = "PRODUCTO"
	ItemTypeServicio = "SERVICIO"

	InvoiceTypeMostrador   = "MOSTRADOR"
	InvoiceTypeTaller      = "TALLER"
	InvoiceTypeHoteleria   = "HOTELERIA"
	InvoiceTypeComanda     = "COMANDA"
	InvoiceTypeCorporativa = "CORPORATIVA_CXC"

	DocStatusBorrador   = "BORRADOR"
	DocStatusConfirmada = "CONFIRMADA"
	DocStatusAnuladaNC  = "ANULADA_NC"

	StatusBorrador     = "Borrador"
	StatusPagada       = "Pagada"
	StatusPendienteCxC = "Pendiente CxC"
	StatusAnuladaNC    = "Anulada NC"

	NoteKindCredit = "CREDIT"
	NoteKindDebit  = "DEBIT"

	DocKindInvoice    = "INVOICE"
	DocKindCreditNote = "CREDIT_NOTE"
	DocKindDebitNote  = "DEBIT_NOTE"

	DianStageSinEnviar = "SIN_ENVIAR"
	DianStageEnviada   = "ENVIADA"
	DianStageAceptada  = "ACEPTADA"
	DianStageRechazada = "RECHAZADA"

	DianStatusEnviada   = "ENVIADA DIAN"
	DianStatusAceptada  = "ACEPTADA DIAN"
	DianStatusRechazada = "RECHAZADA DIAN"

	SaveModeDraft   = "DRAFT"
	SaveModeConfirm = "CONFIRM"

	LayoutTaller = "factura_taller"
)

type InvoiceItem struct {
	ProductID   string  `json:"productId"`
	Code        string  `json:"code"`
	Description string  `json:"description"`
	ItemType    string  `json:"itemType"`
	Quantity    float64 `json:"quantity"`
	UnitPrice   float64 `json:"unitPrice"`
	TaxPct      float64 `json:"taxPct"`
	Subtotal    float64 `json:"subtotal"`
	WorkerID    string  `json:"workerId,omitempty"`
	WorkerName  string  `json:"workerName,omitempty"`
}

func (i InvoiceItem) Clone() InvoiceItem {
	return i
}

type WorkshopMetadata struct {
	VehicleBrand string `json:"vehicleBrand,omitempty"`
	CurrentKm    string `json:"currentKm,omitempty"`
	NextOilKm    string `json:"nextOilKm,omitempty"`
	WorkOrderID  string `json:"workOrderId,omitempty"`
}

func (m WorkshopMetadata) IsEmpty() bool {
	return strings.TrimSpace(m.VehicleBrand) == "" &&
		strings.TrimSpace(m.CurrentKm) == "" &&
		strings.TrimSpace(m.NextOilKm) == "" &&
		strings.TrimSpace(m.WorkOrderID) == ""
}

type Invoice struct {
	ID               string           `json:"id"`
	Number           string           `json:"number"`
	InvoiceType      string           `json:"invoiceType"`
	DocStatus        string           `json:"docStatus"`
	IssueDate        string           `json:"issueDate"`
	Date             string           `json:"date"`
	DueDate          string           `json:"dueDate,omitempty"`
	PurchaseOrderRef string           `json:"purchaseOrderRef,omitempty"`
	CustomerID       string           `json:"customerId"`
	CustomerName     string           `json:"customerName"`
	CustomerNIT      string           `json:"customerNit"`
	CustomerPhone    string           `json:"customerPhone,omitempty"`
	CustomerAddress  string           `json:"customerAddress,omitempty"`
	ContractID       string           `json:"contractId,omitempty"`
	DiscountPct      float64          `json:"discountPct"`
	VehicleID        string           `json:"vehicleId,omitempty"`
	Plate            string           `json:"plate,omitempty"`
	MechanicID       string           `json:"mechanicId,omitempty"`
	MechanicName     string           `json:"mechanicName,omitempty"`
	WorkshopMeta     WorkshopMetadata `json:"workshopMeta"`
	LinkedRoomID     string           `json:"linkedRoomId,omitempty"`
	LinkedTableID    string           `json:"linkedTableId,omitempty"`
	LayoutVariant    string           `json:"layoutVariant,omitempty"`
	CUFE             string           `json:"cufe,omitempty"`
	DianStatus       string           `json:"dianStatus,omitempty"`
	DianStage        string           `json:"dianStage"`
	TrackID          string           `json:"trackId,omitempty"`
	DianSentAt       string           `json:"dianSentAt,omitempty"`
	DianRespondedAt  string           `json:"dianRespondedAt,omitempty"`
	RejectionCode    string           `json:"rejectionCode,omitempty"`
	RejectionMessage string           `json:"rejectionMessage,omitempty"`
	DianAttempts     int              `json:"dianAttempts,omitempty"`
	Editable         bool             `json:"editable"`
	Items            []InvoiceItem    `json:"items"`
	Subtotal         float64          `json:"subtotal"`
	DiscountTotal    float64          `json:"discountTotal"`
	TaxTotal         float64          `json:"taxTotal"`
	Total            float64          `json:"total"`
	CreditedTotal    float64          `json:"creditedTotal"`
	DebitedTotal     float64          `json:"debitedTotal"`
	PaymentMethod    string           `json:"paymentMethod"`
	AmountPaid       float64          `json:"amountPaid"`
	PendingBalance   float64          `json:"pendingBalance"`
	Status           string           `json:"status"`
	Notes            string           `json:"notes,omitempty"`
	Actor            string           `json:"actor,omitempty"`
}

func (inv Invoice) Clone() Invoice {
	cp := inv
	if inv.Items != nil {
		cp.Items = make([]InvoiceItem, len(inv.Items))
		copy(cp.Items, inv.Items)
	} else {
		cp.Items = []InvoiceItem{}
	}
	return cp
}

type AdjustmentNote struct {
	ID                string        `json:"id"`
	Number            string        `json:"number"`
	NoteKind          string        `json:"noteKind"`
	InvoiceID         string        `json:"invoiceId"`
	ReferencedCUFE    string        `json:"referencedCufe,omitempty"`
	CustomerID        string        `json:"customerId"`
	CustomerName      string        `json:"customerName"`
	CustomerNIT       string        `json:"customerNit"`
	ReasonCode        string        `json:"reasonCode"`
	ReasonDescription string        `json:"reasonDescription"`
	RestockInventory  bool          `json:"restockInventory"`
	DocStatus         string        `json:"docStatus"`
	CUDE              string        `json:"cude,omitempty"`
	DianStage         string        `json:"dianStage"`
	DianStatus        string        `json:"dianStatus,omitempty"`
	TrackID           string        `json:"trackId,omitempty"`
	DianSentAt        string        `json:"dianSentAt,omitempty"`
	DianRespondedAt   string        `json:"dianRespondedAt,omitempty"`
	RejectionCode     string        `json:"rejectionCode,omitempty"`
	RejectionMessage  string        `json:"rejectionMessage,omitempty"`
	DianAttempts      int           `json:"dianAttempts,omitempty"`
	Editable          bool          `json:"editable"`
	Items             []InvoiceItem `json:"items"`
	Subtotal          float64       `json:"subtotal"`
	TaxTotal          float64       `json:"taxTotal"`
	Total             float64       `json:"total"`
	IssueDate         string        `json:"issueDate"`
	Actor             string        `json:"actor,omitempty"`
}

func (n AdjustmentNote) Clone() AdjustmentNote {
	cp := n
	if n.Items != nil {
		cp.Items = make([]InvoiceItem, len(n.Items))
		copy(cp.Items, n.Items)
	} else {
		cp.Items = []InvoiceItem{}
	}
	return cp
}

type DianTransmission struct {
	DocumentKind     string `json:"documentKind"`
	DocumentID       string `json:"documentId"`
	DianStage        string `json:"dianStage"`
	CUFEOrCUDE       string `json:"cufeOrCude,omitempty"`
	ReferencedCUFE   string `json:"referencedCufe,omitempty"`
	TrackID          string `json:"trackId,omitempty"`
	Environment      string `json:"environment"`
	SentAt           string `json:"sentAt,omitempty"`
	RespondedAt      string `json:"respondedAt,omitempty"`
	RejectionCode    string `json:"rejectionCode,omitempty"`
	RejectionMessage string `json:"rejectionMessage,omitempty"`
	Attempts         int    `json:"attempts"`
}

func (dt DianTransmission) Clone() DianTransmission {
	return dt
}

func InferInvoiceType(inv Invoice) string {
	t := strings.ToUpper(strings.TrimSpace(inv.InvoiceType))
	switch t {
	case InvoiceTypeMostrador, InvoiceTypeTaller, InvoiceTypeHoteleria, InvoiceTypeComanda, InvoiceTypeCorporativa:
		return t
	}
	if strings.TrimSpace(inv.Plate) != "" || strings.TrimSpace(inv.VehicleID) != "" || strings.TrimSpace(inv.WorkshopMeta.WorkOrderID) != "" {
		return InvoiceTypeTaller
	}
	if strings.TrimSpace(inv.LinkedRoomID) != "" {
		return InvoiceTypeHoteleria
	}
	if strings.TrimSpace(inv.LinkedTableID) != "" {
		return InvoiceTypeComanda
	}
	if strings.TrimSpace(inv.ContractID) != "" || strings.TrimSpace(inv.PurchaseOrderRef) != "" || strings.TrimSpace(inv.DueDate) != "" {
		return InvoiceTypeCorporativa
	}
	return InvoiceTypeMostrador
}

func HydrateInvoiceState(inv *Invoice, dt *DianTransmission) {
	if inv == nil {
		return
	}
	inv.Number = inv.ID
	if inv.Date == "" {
		inv.Date = inv.IssueDate
	}
	inv.InvoiceType = InferInvoiceType(*inv)
	if strings.TrimSpace(inv.DocStatus) == "" {
		inv.DocStatus = DocStatusConfirmada
	}
	if dt != nil {
		inv.DianStage = dt.DianStage
		inv.TrackID = dt.TrackID
		inv.DianSentAt = dt.SentAt
		inv.DianRespondedAt = dt.RespondedAt
		inv.RejectionCode = dt.RejectionCode
		inv.RejectionMessage = dt.RejectionMessage
		inv.DianAttempts = dt.Attempts
		switch dt.DianStage {
		case DianStageAceptada:
			if strings.TrimSpace(dt.CUFEOrCUDE) != "" {
				inv.CUFE = dt.CUFEOrCUDE
			}
			inv.DianStatus = DianStatusAceptada
		case DianStageEnviada:
			inv.CUFE = ""
			inv.DianStatus = DianStatusEnviada
		case DianStageRechazada:
			inv.CUFE = ""
			inv.DianStatus = DianStatusRechazada
		default:
			inv.DianStage = DianStageSinEnviar
			inv.CUFE = ""
		}
	} else {
		if strings.TrimSpace(inv.CUFE) != "" {
			inv.DianStage = DianStageAceptada
			if inv.DianStatus == "" {
				inv.DianStatus = DianStatusAceptada
			}
		} else if strings.TrimSpace(inv.DianStage) == "" {
			inv.DianStage = DianStageSinEnviar
		}
	}
	inv.Editable = inv.DocStatus != DocStatusAnuladaNC &&
		inv.DianStage != DianStageEnviada &&
		inv.DianStage != DianStageAceptada
}

func DocumentKindForNoteKind(noteKind string) string {
	if strings.EqualFold(strings.TrimSpace(noteKind), NoteKindDebit) {
		return DocKindDebitNote
	}
	return DocKindCreditNote
}

func HydrateAdjustmentNoteState(note *AdjustmentNote, dt *DianTransmission) {
	if note == nil {
		return
	}
	note.Number = note.ID
	if strings.TrimSpace(note.DocStatus) == "" {
		note.DocStatus = DocStatusConfirmada
	}
	if dt != nil {
		note.DianStage = dt.DianStage
		note.TrackID = dt.TrackID
		note.DianSentAt = dt.SentAt
		note.DianRespondedAt = dt.RespondedAt
		note.RejectionCode = dt.RejectionCode
		note.RejectionMessage = dt.RejectionMessage
		note.DianAttempts = dt.Attempts
		switch dt.DianStage {
		case DianStageAceptada:
			if strings.TrimSpace(dt.CUFEOrCUDE) != "" {
				note.CUDE = dt.CUFEOrCUDE
			}
			note.DianStatus = DianStatusAceptada
		case DianStageEnviada:
			note.CUDE = ""
			note.DianStatus = DianStatusEnviada
		case DianStageRechazada:
			note.CUDE = ""
			note.DianStatus = DianStatusRechazada
		default:
			note.DianStage = DianStageSinEnviar
			note.CUDE = ""
			note.DianStatus = ""
		}
	} else {
		if strings.TrimSpace(note.CUDE) != "" {
			note.DianStage = DianStageAceptada
			if note.DianStatus == "" {
				note.DianStatus = DianStatusAceptada
			}
		} else if strings.TrimSpace(note.DianStage) == "" {
			note.DianStage = DianStageSinEnviar
		}
	}
	note.Editable = note.DianStage != DianStageEnviada && note.DianStage != DianStageAceptada
}

func DefaultReasonDescription(noteKind, reasonCode string) string {
	code := strings.TrimSpace(reasonCode)
	if strings.EqualFold(strings.TrimSpace(noteKind), NoteKindDebit) {
		switch code {
		case "1":
			return "Intereses moratorios o financieros"
		case "2":
			return "Gastos por cobrar adicionales"
		case "3":
			return "Cambio del valor comercial mayor"
		default:
			return "Otros conceptos de Nota Débito"
		}
	}
	switch code {
	case "1":
		return "Devolución parcial de los bienes y/o no aceptación parcial del servicio"
	case "2":
		return "Anulación de factura electrónica"
	case "3":
		return "Rebaja o descuento parcial o total"
	case "4":
		return "Ajuste de precio"
	default:
		return "Otros conceptos de Nota Crédito"
	}
}
