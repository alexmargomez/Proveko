package domain

import (
	"strings"
)

const (
	SchemaName           = "accounting"
	ModuleKeyAccounting  = "comprobantes_puc"
	ModuleKeyFinancials  = "estados_financieros"
	ModuleKeyTaxes       = "impuestos_retenciones"
	ModuleKeyExogenaUgpp = "exogena_ugpp"
	ModuleKeyTaxPlanning = "planeacion_sanciones"

	VoucherSeqPrefix   = "CMP"
	VoucherSeqStart    = 900
	RetentionSeqPrefix = "RET"
	RetentionSeqStart  = 400
	PaperSeqPrefix     = "PPT"
	PaperSeqStart      = 700

	DefaultThirdPartyName = "Tercero General"
	DefaultThirdPartyNit  = "222222222222"
	DefaultUvtCOP         = 49799.0
	DefaultSmmlvCOP       = 1423500.0

	ErrDoubleEntrySameAccountMsg = "La cuenta débito y la cuenta crédito deben ser distintas para cumplir partida doble"
	ErrDoubleEntryUnbalancedMsg  = "El comprobante está descuadrado: la suma de débitos debe ser exactamente igual a la suma de créditos"
)

func AllAccountingModules() []string {
	return []string{
		ModuleKeyAccounting,
		ModuleKeyFinancials,
		ModuleKeyTaxes,
		ModuleKeyExogenaUgpp,
		ModuleKeyTaxPlanning,
	}
}

type PucAccount struct {
	ID        string `json:"id"`
	Code      string `json:"code"`
	Name      string `json:"name"`
	Category  string `json:"category"`
	CreatedAt string `json:"createdAt"`
}

func (a *PucAccount) Clone() *PucAccount {
	if a == nil {
		return nil
	}
	cp := *a
	return &cp
}

func DefaultPucCatalog(createdAt string) []*PucAccount {
	return []*PucAccount{
		{ID: "puc-110505", Code: "110505", Name: "Caja General", Category: "Activo", CreatedAt: createdAt},
		{ID: "puc-111005", Code: "111005", Name: "Bancos Moneda Nacional", Category: "Activo", CreatedAt: createdAt},
		{ID: "puc-130505", Code: "130505", Name: "Clientes Nacionales", Category: "Activo", CreatedAt: createdAt},
		{ID: "puc-135515", Code: "135515", Name: "Anticipo Retención en la Fuente", Category: "Activo", CreatedAt: createdAt},
		{ID: "puc-143505", Code: "143505", Name: "Mercancías no Fabricadas por la Empresa", Category: "Activo", CreatedAt: createdAt},
		{ID: "puc-220505", Code: "220505", Name: "Proveedores Nacionales", Category: "Pasivo", CreatedAt: createdAt},
		{ID: "puc-233525", Code: "233525", Name: "Costos y Gastos por Pagar — Honorarios", Category: "Pasivo", CreatedAt: createdAt},
		{ID: "puc-236505", Code: "236505", Name: "Retefuente Salarios y Pagos Laborales", Category: "Pasivo", CreatedAt: createdAt},
		{ID: "puc-236515", Code: "236515", Name: "Retefuente Honorarios y Consultoría", Category: "Pasivo", CreatedAt: createdAt},
		{ID: "puc-236525", Code: "236525", Name: "Retefuente Servicios Generales", Category: "Pasivo", CreatedAt: createdAt},
		{ID: "puc-236540", Code: "236540", Name: "Retefuente Compras Generales", Category: "Pasivo", CreatedAt: createdAt},
		{ID: "puc-236805", Code: "236805", Name: "Impuesto Industria y Comercio Retenido (ReteICA)", Category: "Pasivo", CreatedAt: createdAt},
		{ID: "puc-237005", Code: "237005", Name: "Aportes a Entidades Promotoras de Salud y Pensión", Category: "Pasivo", CreatedAt: createdAt},
		{ID: "puc-240805", Code: "240805", Name: "IVA Generado en Ventas", Category: "Pasivo", CreatedAt: createdAt},
		{ID: "puc-240810", Code: "240810", Name: "IVA Descontable en Compras y Servicios", Category: "Pasivo", CreatedAt: createdAt},
		{ID: "puc-250505", Code: "250505", Name: "Salarios y Prestaciones por Pagar", Category: "Pasivo", CreatedAt: createdAt},
		{ID: "puc-311505", Code: "311505", Name: "Cuotas o Partes de Interés Social / Capital", Category: "Patrimonio", CreatedAt: createdAt},
		{ID: "puc-360505", Code: "360505", Name: "Utilidad del Ejercicio", Category: "Patrimonio", CreatedAt: createdAt},
		{ID: "puc-413505", Code: "413505", Name: "Ingresos Operacionales Comercio", Category: "Ingreso", CreatedAt: createdAt},
		{ID: "puc-415505", Code: "415505", Name: "Ingresos por Servicios Profesionales y Técnicos", Category: "Ingreso", CreatedAt: createdAt},
		{ID: "puc-510506", Code: "510506", Name: "Gastos de Personal — Sueldos", Category: "Gasto", CreatedAt: createdAt},
		{ID: "puc-510527", Code: "510527", Name: "Gastos de Personal — Auxilio de Transporte", Category: "Gasto", CreatedAt: createdAt},
		{ID: "puc-510570", Code: "510570", Name: "Aportes a Fondos de Pensiones y Parafiscales", Category: "Gasto", CreatedAt: createdAt},
		{ID: "puc-511025", Code: "511025", Name: "Honorarios Asesoría Jurídica, Contable y Técnica", Category: "Gasto", CreatedAt: createdAt},
		{ID: "puc-512010", Code: "512010", Name: "Arrendamientos Construcciones y Edificaciones", Category: "Gasto", CreatedAt: createdAt},
		{ID: "puc-513530", Code: "513530", Name: "Servicios Públicos y Operación", Category: "Gasto", CreatedAt: createdAt},
		{ID: "puc-613505", Code: "613505", Name: "Costo de Ventas Comercio al por Mayor y Menor", Category: "Costo", CreatedAt: createdAt},
	}
}

type VoucherLine struct {
	LineNumber     int     `json:"lineNumber"`
	AccountID      string  `json:"accountId"`
	AccountCode    string  `json:"accountCode"`
	AccountName    string  `json:"accountName"`
	ThirdPartyName string  `json:"thirdPartyName"`
	ThirdPartyNit  string  `json:"thirdPartyNit"`
	CostCenter     string  `json:"costCenter"`
	Description    string  `json:"description"`
	Debit          float64 `json:"debit"`
	Credit         float64 `json:"credit"`
}

type VoucherLineInput struct {
	AccountID      string  `json:"accountId"`
	ThirdPartyName string  `json:"thirdPartyName"`
	ThirdPartyNit  string  `json:"thirdPartyNit"`
	CostCenter     string  `json:"costCenter"`
	Description    string  `json:"description"`
	Debit          float64 `json:"debit"`
	Credit         float64 `json:"credit"`
}

type AccountingVoucher struct {
	ID                string        `json:"id"`
	Code              string        `json:"code"`
	VoucherType       string        `json:"voucherType"`
	CostCenter        string        `json:"costCenter"`
	PeriodYM          string        `json:"periodYm"`
	Status            string        `json:"status"`
	CreatedBy         string        `json:"createdBy"`
	DebitAccountID    string        `json:"debitAccountId"`
	DebitAccountCode  string        `json:"debitAccountCode"`
	DebitAccountName  string        `json:"debitAccountName"`
	CreditAccountID   string        `json:"creditAccountId"`
	CreditAccountCode string        `json:"creditAccountCode"`
	CreditAccountName string        `json:"creditAccountName"`
	ThirdPartyID      string        `json:"thirdPartyId"`
	ThirdPartyName    string        `json:"thirdPartyName"`
	ThirdPartyNit     string        `json:"thirdPartyNit"`
	Concept           string        `json:"concept"`
	Amount            float64       `json:"amount"`
	Lines             []VoucherLine `json:"lines"`
	CreatedAt         string        `json:"createdAt"`
}

func (v *AccountingVoucher) Clone() *AccountingVoucher {
	if v == nil {
		return nil
	}
	cp := *v
	if len(v.Lines) > 0 {
		cp.Lines = make([]VoucherLine, len(v.Lines))
		copy(cp.Lines, v.Lines)
	} else {
		cp.Lines = v.EffectiveLines()
	}
	return &cp
}

func (v *AccountingVoucher) EffectiveLines() []VoucherLine {
	if v == nil {
		return nil
	}
	if len(v.Lines) >= 2 {
		out := make([]VoucherLine, len(v.Lines))
		copy(out, v.Lines)
		return out
	}
	cc := strings.TrimSpace(v.CostCenter)
	if cc == "" {
		cc = "General"
	}
	return []VoucherLine{
		{
			LineNumber:     1,
			AccountID:      v.DebitAccountID,
			AccountCode:    v.DebitAccountCode,
			AccountName:    v.DebitAccountName,
			ThirdPartyName: v.ThirdPartyName,
			ThirdPartyNit:  v.ThirdPartyNit,
			CostCenter:     cc,
			Description:    v.Concept,
			Debit:          v.Amount,
			Credit:         0,
		},
		{
			LineNumber:     2,
			AccountID:      v.CreditAccountID,
			AccountCode:    v.CreditAccountCode,
			AccountName:    v.CreditAccountName,
			ThirdPartyName: v.ThirdPartyName,
			ThirdPartyNit:  v.ThirdPartyNit,
			CostCenter:     cc,
			Description:    v.Concept,
			Debit:          0,
			Credit:         v.Amount,
		},
	}
}

type AccountBalance struct {
	AccountID    string  `json:"accountId"`
	Code         string  `json:"code"`
	Name         string  `json:"name"`
	Category     string  `json:"category"`
	Nature       string  `json:"nature"`
	TotalDebits  float64 `json:"totalDebits"`
	TotalCredits float64 `json:"totalCredits"`
	NetBalance   float64 `json:"netBalance"`
}

func (b *AccountBalance) Clone() *AccountBalance {
	if b == nil {
		return nil
	}
	cp := *b
	return &cp
}

type FinancialStatementsSummary struct {
	TotalAssets                 float64 `json:"totalAssets"`
	TotalLiabilities            float64 `json:"totalLiabilities"`
	TotalEquity                 float64 `json:"totalEquity"`
	TotalRevenue                float64 `json:"totalRevenue"`
	TotalCosts                  float64 `json:"totalCosts"`
	GrossProfit                 float64 `json:"grossProfit"`
	TotalExpenses               float64 `json:"totalExpenses"`
	NetIncome                   float64 `json:"netIncome"`
	TotalDebits                 float64 `json:"totalDebits"`
	TotalCredits                float64 `json:"totalCredits"`
	EquityPlusLiabilitiesAndNet float64 `json:"equityPlusLiabilitiesAndNet"`
	EquationDifference          float64 `json:"equationDifference"`
	TrialBalanceSquared         bool    `json:"trialBalanceSquared"`
	PatrimonialEquationBalanced bool    `json:"patrimonialEquationBalanced"`
}

type ClosedPeriod struct {
	PeriodYM string `json:"periodYm"`
	Notes    string `json:"notes"`
	ClosedBy string `json:"closedBy"`
	ClosedAt string `json:"closedAt"`
}

func (p *ClosedPeriod) Clone() *ClosedPeriod {
	if p == nil {
		return nil
	}
	cp := *p
	return &cp
}

type ClosePeriodInput struct {
	PeriodYM string `json:"periodYm"`
	Notes    string `json:"notes"`
}

type TaxRetention struct {
	ID             string  `json:"id"`
	Code           string  `json:"code"`
	TaxKind        string  `json:"taxKind"`
	ConceptCode    string  `json:"conceptCode"`
	ConceptName    string  `json:"conceptName"`
	ThirdPartyName string  `json:"thirdPartyName"`
	ThirdPartyNit  string  `json:"thirdPartyNit"`
	NitDV          string  `json:"nitDv"`
	DaneCode       string  `json:"daneCode"`
	Municipality   string  `json:"municipality"`
	PeriodYM       string  `json:"periodYm"`
	BaseAmount     float64 `json:"baseAmount"`
	RatePct        float64 `json:"ratePct"`
	RetainedAmount float64 `json:"retainedAmount"`
	VoucherCode    string  `json:"voucherCode"`
	CreatedBy      string  `json:"createdBy"`
	CreatedAt      string  `json:"createdAt"`
}

func (t *TaxRetention) Clone() *TaxRetention {
	if t == nil {
		return nil
	}
	cp := *t
	return &cp
}

type CreateRetentionInput struct {
	TaxKind        string  `json:"taxKind"`
	ConceptCode    string  `json:"conceptCode"`
	ConceptName    string  `json:"conceptName"`
	ThirdPartyName string  `json:"thirdPartyName"`
	ThirdPartyNit  string  `json:"thirdPartyNit"`
	DaneCode       string  `json:"daneCode"`
	PeriodYM       string  `json:"periodYm"`
	BaseAmount     float64 `json:"baseAmount"`
	RatePct        float64 `json:"ratePct"`
	AutoPostPuc    bool    `json:"autoPostPuc"`
}

type WorkingPaper struct {
	ID            string         `json:"id"`
	Code          string         `json:"code"`
	PaperType     string         `json:"paperType"`
	Title         string         `json:"title"`
	PeriodYM      string         `json:"periodYm"`
	ThirdPartyNit string         `json:"thirdPartyNit"`
	SummaryValue  float64        `json:"summaryValue"`
	Verdict       string         `json:"verdict"`
	Payload       map[string]any `json:"payload"`
	CreatedBy     string         `json:"createdBy"`
	CreatedAt     string         `json:"createdAt"`
}

func (w *WorkingPaper) Clone() *WorkingPaper {
	if w == nil {
		return nil
	}
	cp := *w
	if w.Payload != nil {
		cp.Payload = make(map[string]any, len(w.Payload))
		for k, val := range w.Payload {
			cp.Payload[k] = val
		}
	}
	return &cp
}

type CreateWorkingPaperInput struct {
	PaperType     string         `json:"paperType"`
	Title         string         `json:"title"`
	PeriodYM      string         `json:"periodYm"`
	ThirdPartyNit string         `json:"thirdPartyNit"`
	SummaryValue  float64        `json:"summaryValue"`
	Verdict       string         `json:"verdict"`
	Payload       map[string]any `json:"payload"`
}

type CreatePucAccountInput struct {
	Code     string `json:"code"`
	Name     string `json:"name"`
	Category string `json:"category"`
}

type CreateVoucherInput struct {
	VoucherType     string             `json:"voucherType"`
	CostCenter      string             `json:"costCenter"`
	PeriodYM        string             `json:"periodYm"`
	DebitAccountID  string             `json:"debitAccountId"`
	CreditAccountID string             `json:"creditAccountId"`
	ThirdPartyID    string             `json:"thirdPartyId"`
	ThirdPartyName  string             `json:"thirdPartyName"`
	ThirdPartyNit   string             `json:"thirdPartyNit"`
	Concept         string             `json:"concept"`
	Amount          float64            `json:"amount"`
	Lines           []VoucherLineInput `json:"lines"`
}

func (in CreateVoucherInput) ResolvedThirdPartyName() string {
	if s := strings.TrimSpace(in.ThirdPartyName); s != "" {
		return s
	}
	return DefaultThirdPartyName
}
