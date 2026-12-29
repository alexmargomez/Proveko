package domain

import (
	"ms-clientes/internal/platform/apperr"
	"ms-clientes/internal/platform/money"
	"strings"
	"time"
)

func BuildOrUpdateReceivable(existing *Receivable, cust Customer, in ReceivableDeltaInput, now time.Time) *Receivable {
	if in.DebtDelta == 0 {
		return existing
	}

	invoiceID := in.InvoiceID
	if invoiceID == "" {
		invoiceID = in.InvoiceNumber
	}
	if invoiceID == "" && in.DebtDelta > 0 {
		invoiceID = money.NewID("FV")
	}

	invoiceNumber := in.InvoiceNumber
	if invoiceNumber == "" {
		invoiceNumber = invoiceID
	}

	issueDate := in.IssueDate
	if issueDate == "" {
		issueDate = now.Format("2006-01-02")
	}

	if in.DebtDelta > 0 {
		if existing != nil {
			cp := existing.Clone()
			cp.PendingBalance = money.RoundCents(cp.PendingBalance + in.DebtDelta)
			if in.InvoiceTotal > cp.InvoiceTotal {
				cp.InvoiceTotal = in.InvoiceTotal
			}
			return &cp
		}
		invTotal := in.InvoiceTotal
		if invTotal < in.DebtDelta {
			invTotal = in.DebtDelta
		}
		return &Receivable{
			InvoiceID:      invoiceID,
			InvoiceNumber:  invoiceNumber,
			IssueDate:      issueDate,
			CustomerID:     cust.ID,
			CustomerName:   cust.Name,
			CustomerNit:    cust.Nit,
			InvoiceTotal:   invTotal,
			PendingBalance: in.DebtDelta,
			Abonos:         []AbonoRecord{},
		}
	}

	if existing == nil {
		return nil
	}
	cp := existing.Clone()
	nextPending := money.RoundCents(cp.PendingBalance + in.DebtDelta)
	if nextPending < 0 {
		nextPending = 0
	}
	cp.PendingBalance = nextPending
	return &cp
}

func ApplyAbono(rec Receivable, cust *Customer, abonoCode string, in RegisterAbonoInput, now time.Time) (Receivable, *Customer, AbonoRecord, error) {
	if !money.IsFinite(in.Amount) || money.RoundCents(in.Amount) <= 0 {
		return Receivable{}, nil, AbonoRecord{}, apperr.Validation("El valor del abono debe ser mayor a cero")
	}
	amount := money.RoundCents(in.Amount)
	if amount > rec.PendingBalance+0.009 {
		return Receivable{}, nil, AbonoRecord{}, apperr.Conflict("El valor del abono excede el saldo pendiente de la factura")
	}

	method := strings.TrimSpace(in.Method)
	if method == "" {
		method = "Transferencia Bancaria"
	}

	abono := AbonoRecord{
		ID:     strings.ToUpper(strings.TrimSpace(abonoCode)),
		Date:   now.Format("2006-01-02 15:04"),
		Amount: amount,
		Method: method,
		Note:   strings.TrimSpace(in.Note),
	}

	updatedRec := rec.Clone()
	nextPending := money.RoundCents(updatedRec.PendingBalance - amount)
	if nextPending < 0 {
		nextPending = 0
	}
	updatedRec.PendingBalance = nextPending
	updatedRec.Abonos = append(updatedRec.Abonos, abono)

	var updatedCust *Customer
	if cust != nil {
		cp := cust.Clone()
		nextDebt := money.RoundCents(cp.CurrentDebt - amount)
		if nextDebt < 0 {
			nextDebt = 0
		}
		cp.CurrentDebt = nextDebt
		updatedCust = &cp
	}

	return updatedRec, updatedCust, abono, nil
}

type SeedBundle struct {
	Tariffs     []Tariff
	Contracts   []Contract
	Customers   []Customer
	Receivables []Receivable
}

func InitialSeedBundle(now time.Time) SeedBundle {
	threeDaysAgo := now.AddDate(0, 0, -3).Format("2006-01-02")
	oneDayAgo := now.AddDate(0, 0, -1).Format("2006-01-02")
	abonoDate := now.AddDate(0, 0, -1).Format("2006-01-02") + " 10:30"

	return SeedBundle{
		Tariffs: []Tariff{
			{ID: "trf-101", Code: "TRF-101", Name: "Tarifa Plena General", DiscountPct: 0},
			{ID: "trf-102", Code: "TRF-102", Name: "Convenio Corporativo Preferencial", DiscountPct: 8},
			{ID: "trf-103", Code: "TRF-103", Name: "Distribuidor Mayorista Institucional", DiscountPct: 12},
		},
		Contracts: []Contract{
			{
				ID:               "cnv-201",
				Code:             "CNV-201",
				Name:             "Convenio Suministros Inversiones Andinas",
				EntityNit:        "900.412.889-1",
				TariffID:         "trf-102",
				TariffName:       "Convenio Corporativo Preferencial",
				BudgetCeiling:    25000000,
				ConsumedAmount:   4850000,
				AvailableBalance: 20150000,
			},
			{
				ID:               "cnv-202",
				Code:             "CNV-202",
				Name:             "Acuerdo Marco Distribuidora del Valle",
				EntityNit:        "890.305.114-7",
				TariffID:         "trf-103",
				TariffName:       "Distribuidor Mayorista Institucional",
				BudgetCeiling:    40000000,
				ConsumedAmount:   9200000,
				AvailableBalance: 30800000,
			},
		},
		Customers: []Customer{
			{
				ID:           "cli-101",
				Code:         "CLI-101",
				Name:         "Inversiones Andinas S.A.S.",
				Nit:          "900.412.889-1",
				Phone:        "6017428810",
				Email:        "tesoreria@inversionesandinas.co",
				Address:      "Av. El Dorado # 68C-61 Of. 404, Bogotá D.C.",
				ContractID:   "cnv-201",
				ContractCode: "CNV-201",
				TariffID:     "trf-102",
				TariffName:   "Convenio Corporativo Preferencial",
				CreditLimit:  15000000,
				CurrentDebt:  1850000,
			},
			{
				ID:           "cli-102",
				Code:         "CLI-102",
				Name:         "Distribuidora del Valle Ltda.",
				Nit:          "890.305.114-7",
				Phone:        "6024851920",
				Email:        "cuentasporpagar@distrivalle.com.co",
				Address:      "Calle 18 Norte # 5N-34, Cali",
				ContractID:   "cnv-202",
				ContractCode: "CNV-202",
				TariffID:     "trf-103",
				TariffName:   "Distribuidor Mayorista Institucional",
				CreditLimit:  20000000,
				CurrentDebt:  940000,
			},
			{
				ID:           "cli-103",
				Code:         "CLI-103",
				Name:         "Clínica Metropolitana S.A.",
				Nit:          "800.198.445-6",
				Phone:        "6043209900",
				Email:        "facturacion@clinicametropolitana.co",
				Address:      "Cra. 43A # 14-57, Medellín",
				ContractID:   "",
				ContractCode: "",
				TariffID:     "trf-101",
				TariffName:   "Tarifa Plena General",
				CreditLimit:  8000000,
				CurrentDebt:  0,
			},
		},
		Receivables: []Receivable{
			{
				InvoiceID:      "FV-1041",
				InvoiceNumber:  "FV-1041",
				IssueDate:      threeDaysAgo,
				CustomerID:     "cli-101",
				CustomerName:   "Inversiones Andinas S.A.S.",
				CustomerNit:    "900.412.889-1",
				InvoiceTotal:   2350000,
				PendingBalance: 1850000,
				Abonos: []AbonoRecord{
					{
						ID:     "ABN-501",
						Date:   abonoDate,
						Amount: 500000,
						Method: "Transferencia Bancaria",
						Note:   "Abono parcial transferencia empresarial",
					},
				},
			},
			{
				InvoiceID:      "FV-1048",
				InvoiceNumber:  "FV-1048",
				IssueDate:      oneDayAgo,
				CustomerID:     "cli-102",
				CustomerName:   "Distribuidora del Valle Ltda.",
				CustomerNit:    "890.305.114-7",
				InvoiceTotal:   940000,
				PendingBalance: 940000,
				Abonos:         []AbonoRecord{},
			},
		},
	}
}
