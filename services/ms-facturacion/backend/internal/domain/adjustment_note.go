package domain

import (
	"crypto/sha512"
	"encoding/hex"
	"fmt"
	"ms-facturacion/internal/platform/money"
	"strings"
)

type Quote struct {
	ID           string        `json:"id"`
	CreatedAt    string        `json:"createdAt"`
	CustomerID   string        `json:"customerId"`
	CustomerName string        `json:"customerName"`
	CustomerNIT  string        `json:"customerNit"`
	ValidUntil   string        `json:"validUntil"`
	Items        []InvoiceItem `json:"items"`
	Subtotal     float64       `json:"subtotal"`
	TaxTotal     float64       `json:"taxTotal"`
	Total        float64       `json:"total"`
	Status       string        `json:"status"`
	Notes        string        `json:"notes"`
}

func (q Quote) Clone() Quote {
	cp := q
	if q.Items != nil {
		cp.Items = make([]InvoiceItem, len(q.Items))
		copy(cp.Items, q.Items)
	} else {
		cp.Items = []InvoiceItem{}
	}
	return cp
}

type SalesSummary struct {
	InvoiceCount            int     `json:"invoiceCount"`
	QuoteCount              int     `json:"quoteCount"`
	TotalSales              float64 `json:"totalSales"`
	TotalDiscount           float64 `json:"totalDiscount"`
	TotalTax                float64 `json:"totalTax"`
	TotalCollected          float64 `json:"totalCollected"`
	TotalPendingReceivables float64 `json:"totalPendingReceivables"`
	CashSales               float64 `json:"cashSales"`
	DigitalSales            float64 `json:"digitalSales"`
	CashCollected           float64 `json:"cashCollected"`
	DigitalCollected        float64 `json:"digitalCollected"`
	DianAcceptedCount       int     `json:"dianAcceptedCount"`
	WorkshopInvoiceCount    int     `json:"workshopInvoiceCount"`
}

type CreateInvoiceInput struct {
	SaveMode          string           `json:"saveMode"`
	InvoiceType       string           `json:"invoiceType"`
	DueDate           string           `json:"dueDate"`
	PurchaseOrderRef  string           `json:"purchaseOrderRef"`
	CustomerID        string           `json:"customerId"`
	CustomerName      string           `json:"customerName"`
	CustomerNIT       string           `json:"customerNit"`
	CustomerPhone     string           `json:"customerPhone"`
	CustomerAddress   string           `json:"customerAddress"`
	ContractID        string           `json:"contractId"`
	DiscountPct       *float64         `json:"discountPct"`
	VehicleID         string           `json:"vehicleId"`
	Plate             string           `json:"plate"`
	MechanicID        string           `json:"mechanicId"`
	MechanicName      string           `json:"mechanicName"`
	WorkshopMeta      WorkshopMetadata `json:"workshopMeta"`
	LinkedWorkOrderID string           `json:"linkedWorkOrderId"`
	LinkedRoomID      string           `json:"linkedRoomId"`
	LinkedTableID     string           `json:"linkedTableId"`
	LayoutVariant     string           `json:"layoutVariant"`
	Items             []InvoiceItem    `json:"items"`
	PaymentMethod     string           `json:"paymentMethod"`
	AmountPaid        *float64         `json:"amountPaid"`
	Notes             string           `json:"notes"`
	RenderPrint       bool             `json:"renderPrint"`
}

type UpdateInvoiceInput = CreateInvoiceInput

type CreateInvoiceResult struct {
	Invoice   Invoice `json:"invoice"`
	PrintHTML string  `json:"printHtml"`
	Replayed  bool    `json:"-"`
}

type CreateAdjustmentNoteInput struct {
	SaveMode          string        `json:"saveMode"`
	NoteKind          string        `json:"noteKind"`
	InvoiceID         string        `json:"invoiceId"`
	CustomerName      string        `json:"customerName"`
	CustomerNIT       string        `json:"customerNit"`
	ReasonCode        string        `json:"reasonCode"`
	ReasonDescription string        `json:"reasonDescription"`
	RestockInventory  bool          `json:"restockInventory"`
	Items             []InvoiceItem `json:"items"`
}

type UpdateAdjustmentNoteInput = CreateAdjustmentNoteInput

type DianSendInput struct {
	DocumentKind string `json:"documentKind"`
	DocumentID   string `json:"documentId"`
}

type DianRespondInput struct {
	DocumentKind     string `json:"documentKind"`
	DocumentID       string `json:"documentId"`
	Outcome          string `json:"outcome"`
	RejectionCode    string `json:"rejectionCode"`
	RejectionMessage string `json:"rejectionMessage"`
}

type DianActionResult struct {
	Transmission   DianTransmission `json:"transmission"`
	Invoice        *Invoice         `json:"invoice,omitempty"`
	AdjustmentNote *AdjustmentNote  `json:"adjustmentNote,omitempty"`
}

type CreateQuoteInput struct {
	CustomerID   string        `json:"customerId"`
	CustomerName string        `json:"customerName"`
	CustomerNIT  string        `json:"customerNit"`
	ValidUntil   string        `json:"validUntil"`
	Notes        string        `json:"notes"`
	Items        []InvoiceItem `json:"items"`
}

type PosState struct {
	NextInvoiceNumber    string             `json:"nextInvoiceNumber"`
	NextQuoteNumber      string             `json:"nextQuoteNumber"`
	NextCreditNoteNumber string             `json:"nextCreditNoteNumber"`
	NextDebitNoteNumber  string             `json:"nextDebitNoteNumber"`
	Invoices             []Invoice          `json:"invoices"`
	Quotes               []Quote            `json:"quotes"`
	AdjustmentNotes      []AdjustmentNote   `json:"adjustmentNotes"`
	DianTransmissions    []DianTransmission `json:"dianTransmissions"`
	Summary              SalesSummary       `json:"summary"`
}

func ComputeSummary(invoices []Invoice, quoteCount int) SalesSummary {
	var out SalesSummary
	out.QuoteCount = quoteCount
	for _, inv := range invoices {
		if inv.DocStatus == DocStatusBorrador {
			continue
		}
		out.InvoiceCount++
		if inv.DocStatus != DocStatusAnuladaNC {
			netTotal := money.RoundCents(inv.Total - inv.CreditedTotal + inv.DebitedTotal)
			if netTotal < 0 {
				netTotal = 0
			}
			out.TotalSales = money.RoundCents(out.TotalSales + netTotal)
			out.TotalDiscount = money.RoundCents(out.TotalDiscount + inv.DiscountTotal)
			out.TotalTax = money.RoundCents(out.TotalTax + inv.TaxTotal)
			out.TotalCollected = money.RoundCents(out.TotalCollected + inv.AmountPaid)
			out.TotalPendingReceivables = money.RoundCents(out.TotalPendingReceivables + inv.PendingBalance)

			methodLower := strings.ToLower(strings.TrimSpace(inv.PaymentMethod))
			if strings.Contains(methodLower, "efectivo") {
				out.CashSales = money.RoundCents(out.CashSales + inv.AmountPaid)
			} else {
				out.DigitalSales = money.RoundCents(out.DigitalSales + inv.AmountPaid)
			}
		}

		if strings.TrimSpace(inv.CUFE) != "" {
			out.DianAcceptedCount++
		}
		if strings.TrimSpace(inv.Plate) != "" || strings.TrimSpace(inv.VehicleID) != "" {
			out.WorkshopInvoiceCount++
		}
	}
	out.CashCollected = out.CashSales
	out.DigitalCollected = out.DigitalSales
	return out
}

func DeterministicCUFE(id, issueDate string, subtotal, discountTotal, taxTotal, total float64, customerNIT string) string {
	canonical := fmt.Sprintf(
		"%s|%s|%.2f|%.2f|%.2f|%.2f|%s",
		strings.TrimSpace(id),
		strings.TrimSpace(issueDate),
		subtotal,
		discountTotal,
		taxTotal,
		total,
		strings.TrimSpace(customerNIT),
	)
	sum := sha512.Sum384([]byte(canonical))
	return strings.ToUpper(hex.EncodeToString(sum[:]))
}

func DeterministicCUDE(id, issueDate, invoiceID, referencedCUFE string, subtotal, taxTotal, total float64, customerNIT string) string {
	canonical := fmt.Sprintf(
		"CUDE|%s|%s|%s|%s|%.2f|%.2f|%.2f|%s",
		strings.TrimSpace(id),
		strings.TrimSpace(issueDate),
		strings.TrimSpace(invoiceID),
		strings.TrimSpace(referencedCUFE),
		subtotal,
		taxTotal,
		total,
		strings.TrimSpace(customerNIT),
	)
	sum := sha512.Sum384([]byte(canonical))
	return strings.ToUpper(hex.EncodeToString(sum[:]))
}
