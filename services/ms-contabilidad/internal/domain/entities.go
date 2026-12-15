package domain

import (
	"math"
	"strings"

	"ms-contabilidad/internal/platform/apperr"
	"ms-contabilidad/internal/platform/money"
)

const (
	SchemaName            = "accounting"
	ModuleKeyAccounting   = "comprobantes_puc"
	ModuleKeyFinancials   = "estados_financieros"
	ModuleKeyTaxes        = "impuestos_retenciones"
	ModuleKeyExogenaUgpp  = "exogena_ugpp"
	ModuleKeyTaxPlanning  = "planeacion_sanciones"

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
	TotalAssets                   float64 `json:"totalAssets"`
	TotalLiabilities              float64 `json:"totalLiabilities"`
	TotalEquity                   float64 `json:"totalEquity"`
	TotalRevenue                  float64 `json:"totalRevenue"`
	TotalCosts                    float64 `json:"totalCosts"`
	GrossProfit                   float64 `json:"grossProfit"`
	TotalExpenses                 float64 `json:"totalExpenses"`
	NetIncome                     float64 `json:"netIncome"`
	TotalDebits                   float64 `json:"totalDebits"`
	TotalCredits                  float64 `json:"totalCredits"`
	EquityPlusLiabilitiesAndNet   float64 `json:"equityPlusLiabilitiesAndNet"`
	EquationDifference            float64 `json:"equationDifference"`
	TrialBalanceSquared           bool    `json:"trialBalanceSquared"`
	PatrimonialEquationBalanced   bool    `json:"patrimonialEquationBalanced"`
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

func (in CreateVoucherInput) ResolvedThirdPartyNit() string {
	if s := strings.TrimSpace(in.ThirdPartyNit); s != "" {
		return s
	}
	return DefaultThirdPartyNit
}

func (in CreateVoucherInput) ResolvedVoucherType() string {
	vt := strings.ToUpper(strings.TrimSpace(in.VoucherType))
	switch vt {
	case "CD", "CI", "CE", "CC", "NC", "NOM":
		return vt
	default:
		return "CD"
	}
}

func (in CreateVoucherInput) ResolvedCostCenter() string {
	if cc := strings.TrimSpace(in.CostCenter); cc != "" {
		return cc
	}
	return "General"
}

type AllState struct {
	NextCode            string                     `json:"nextCode"`
	NextVoucherCode     string                     `json:"nextVoucherCode"`
	NextRetentionCode   string                     `json:"nextRetentionCode"`
	NextPaperCode       string                     `json:"nextPaperCode"`
	DefaultUvt          float64                    `json:"defaultUvt"`
	DefaultSmmlv        float64                    `json:"defaultSmmlv"`
	PucAccounts         []*PucAccount              `json:"pucAccounts"`
	Vouchers            []*AccountingVoucher       `json:"vouchers"`
	Balances            []*AccountBalance          `json:"balances"`
	FinancialStatements FinancialStatementsSummary `json:"financialStatements"`
	Retentions          []*TaxRetention            `json:"retentions"`
	WorkingPapers       []*WorkingPaper            `json:"workingPapers"`
	ClosedPeriods       []*ClosedPeriod            `json:"closedPeriods"`
	ExogenaDraft        ExogenaPackageDraft        `json:"exogenaDraft"`
	DaneMunicipalities  []DaneMunicipality         `json:"daneMunicipalities"`
}

func ValidatePucCode(raw string) (string, error) {
	code := strings.TrimSpace(raw)
	if len(code) < 2 || len(code) > 12 {
		return "", apperr.Validation("El código PUC debe tener entre 2 y 12 dígitos numéricos")
	}
	for i := 0; i < len(code); i++ {
		if code[i] < '0' || code[i] > '9' {
			return "", apperr.Validation("El código PUC debe contener únicamente dígitos numéricos")
		}
	}
	return code, nil
}

func ValidatePeriodYM(raw string, fallbackCreatedAt string) (string, error) {
	p := strings.TrimSpace(raw)
	if p == "" {
		if len(fallbackCreatedAt) >= 7 {
			return fallbackCreatedAt[:7], nil
		}
		return "2026-12", nil
	}
	if len(p) != 7 || p[4] != '-' {
		return "", apperr.Validation("El periodo contable debe tener formato AAAA-MM (ejemplo: 2026-12)")
	}
	for i, ch := range p {
		if i == 4 {
			continue
		}
		if ch < '0' || ch > '9' {
			return "", apperr.Validation("El periodo contable debe contener año y mes numéricos (AAAA-MM)")
		}
	}
	return p, nil
}

func inferCategoryFromCode(code, category string) string {
	cat := strings.TrimSpace(category)
	if cat != "" {
		return cat
	}
	if len(code) == 0 {
		return "Activo"
	}
	switch code[0] {
	case '1':
		return "Activo"
	case '2':
		return "Pasivo"
	case '3':
		return "Patrimonio"
	case '4':
		return "Ingreso"
	case '5':
		return "Gasto"
	case '6', '7':
		return "Costo"
	default:
		return "Activo"
	}
}

func NewPucAccount(id string, in CreatePucAccountInput, createdAt string) (*PucAccount, error) {
	code, err := ValidatePucCode(in.Code)
	if err != nil {
		return nil, err
	}
	name := strings.TrimSpace(in.Name)
	if name == "" {
		return nil, apperr.Validation("La denominación de la cuenta PUC es obligatoria")
	}
	return &PucAccount{
		ID:        id,
		Code:      code,
		Name:      name,
		Category:  inferCategoryFromCode(code, in.Category),
		CreatedAt: createdAt,
	}, nil
}

func ValidateVoucherBasics(in CreateVoucherInput) error {
	if strings.TrimSpace(in.Concept) == "" {
		return apperr.Validation("El concepto contable es obligatorio")
	}
	if len(in.Lines) > 0 {
		if len(in.Lines) < 2 {
			return apperr.Validation("Un asiento compuesto requiere al menos 2 líneas contables para cumplir partida doble")
		}
		var sumD, sumC float64
		for _, ln := range in.Lines {
			if strings.TrimSpace(ln.AccountID) == "" {
				return apperr.Validation("Todas las líneas del asiento deben tener una subcuenta PUC asignada")
			}
			d := money.RoundCents(ln.Debit)
			c := money.RoundCents(ln.Credit)
			if !money.IsFinite(d) || !money.IsFinite(c) || d < 0 || c < 0 {
				return apperr.Validation("Los valores débito y crédito deben ser montos válidos mayores o iguales a cero")
			}
			if (d <= 0 && c <= 0) || (d > 0 && c > 0) {
				return apperr.Validation("Cada línea contable debe registrar únicamente un valor Débito o un valor Crédito mayor a cero")
			}
			sumD = money.RoundCents(sumD + d)
			sumC = money.RoundCents(sumC + c)
		}
		if sumD <= 0 || math.Abs(sumD-sumC) >= 0.01 {
			return apperr.Validation(ErrDoubleEntryUnbalancedMsg)
		}
		return nil
	}

	debitID := strings.TrimSpace(in.DebitAccountID)
	creditID := strings.TrimSpace(in.CreditAccountID)
	if debitID == "" || creditID == "" {
		return apperr.Validation("Debes seleccionar la cuenta débito y la cuenta crédito")
	}
	if strings.EqualFold(debitID, creditID) {
		return apperr.Validation(ErrDoubleEntrySameAccountMsg)
	}
	if !money.IsFinite(in.Amount) || in.Amount <= 0 {
		return apperr.Validation("El valor del comprobante contable debe ser mayor a cero")
	}
	return nil
}

func BuildAccountingVoucher(
	code string,
	resolveAccount func(ref string) *PucAccount,
	in CreateVoucherInput,
	createdBy string,
	createdAt string,
) (*AccountingVoucher, error) {
	if err := ValidateVoucherBasics(in); err != nil {
		return nil, err
	}
	periodYM, err := ValidatePeriodYM(in.PeriodYM, createdAt)
	if err != nil {
		return nil, err
	}
	author := strings.TrimSpace(createdBy)
	if author == "" {
		author = "contador"
	}
	headerPartyName := in.ResolvedThirdPartyName()
	headerPartyNit := in.ResolvedThirdPartyNit()
	headerCC := in.ResolvedCostCenter()
	concept := strings.TrimSpace(in.Concept)

	rawLines := in.Lines
	if len(rawLines) == 0 {
		amt := money.RoundCents(in.Amount)
		rawLines = []VoucherLineInput{
			{
				AccountID:      strings.TrimSpace(in.DebitAccountID),
				ThirdPartyName: headerPartyName,
				ThirdPartyNit:  headerPartyNit,
				CostCenter:     headerCC,
				Description:    concept,
				Debit:          amt,
				Credit:         0,
			},
			{
				AccountID:      strings.TrimSpace(in.CreditAccountID),
				ThirdPartyName: headerPartyName,
				ThirdPartyNit:  headerPartyNit,
				CostCenter:     headerCC,
				Description:    concept,
				Debit:          0,
				Credit:         amt,
			},
		}
	}

	builtLines := make([]VoucherLine, 0, len(rawLines))
	var sumD, sumC float64
	var primaryDebitAcc *PucAccount
	var primaryCreditAcc *PucAccount
	var maxDebit, maxCredit float64
	distinctAccIDs := make(map[string]bool)

	for idx, rl := range rawLines {
		acc := resolveAccount(strings.TrimSpace(rl.AccountID))
		if acc == nil {
			if len(in.Lines) == 0 && idx == 0 {
				return nil, apperr.NotFound("La cuenta PUC débito seleccionada no existe en el catálogo")
			}
			if len(in.Lines) == 0 && idx == 1 {
				return nil, apperr.NotFound("La cuenta PUC crédito seleccionada no existe en el catálogo")
			}
			return nil, apperr.NotFound("La subcuenta PUC " + strings.TrimSpace(rl.AccountID) + " no existe en el catálogo")
		}
		distinctAccIDs[acc.ID] = true

		d := money.RoundCents(rl.Debit)
		c := money.RoundCents(rl.Credit)
		sumD = money.RoundCents(sumD + d)
		sumC = money.RoundCents(sumC + c)

		if d > maxDebit {
			maxDebit = d
			primaryDebitAcc = acc
		}
		if c > maxCredit {
			maxCredit = c
			primaryCreditAcc = acc
		}

		tpName := strings.TrimSpace(rl.ThirdPartyName)
		if tpName == "" {
			tpName = headerPartyName
		}
		tpNit := strings.TrimSpace(rl.ThirdPartyNit)
		if tpNit == "" {
			tpNit = headerPartyNit
		}
		lineCC := strings.TrimSpace(rl.CostCenter)
		if lineCC == "" {
			lineCC = headerCC
		}
		desc := strings.TrimSpace(rl.Description)
		if desc == "" {
			desc = concept
		}

		builtLines = append(builtLines, VoucherLine{
			LineNumber:     idx + 1,
			AccountID:      acc.ID,
			AccountCode:    acc.Code,
			AccountName:    acc.Name,
			ThirdPartyName: tpName,
			ThirdPartyNit:  tpNit,
			CostCenter:     lineCC,
			Description:    desc,
			Debit:          d,
			Credit:         c,
		})
	}

	if len(distinctAccIDs) < 2 || primaryDebitAcc == nil || primaryCreditAcc == nil || primaryDebitAcc.ID == primaryCreditAcc.ID {
		return nil, apperr.Validation(ErrDoubleEntrySameAccountMsg)
	}
	if sumD <= 0 || math.Abs(sumD-sumC) >= 0.01 {
		return nil, apperr.Validation(ErrDoubleEntryUnbalancedMsg)
	}

	return &AccountingVoucher{
		ID:                code,
		Code:              code,
		VoucherType:       in.ResolvedVoucherType(),
		CostCenter:        headerCC,
		PeriodYM:          periodYM,
		Status:            "ASENTADO",
		CreatedBy:         author,
		DebitAccountID:    primaryDebitAcc.ID,
		DebitAccountCode:  primaryDebitAcc.Code,
		DebitAccountName:  primaryDebitAcc.Name,
		CreditAccountID:   primaryCreditAcc.ID,
		CreditAccountCode: primaryCreditAcc.Code,
		CreditAccountName: primaryCreditAcc.Name,
		ThirdPartyID:      strings.TrimSpace(in.ThirdPartyID),
		ThirdPartyName:    headerPartyName,
		ThirdPartyNit:     headerPartyNit,
		Concept:           concept,
		Amount:            sumD,
		Lines:             builtLines,
		CreatedAt:         createdAt,
	}, nil
}

func NewAccountingVoucher(code string, debitAcc, creditAcc *PucAccount, in CreateVoucherInput, createdAt string) (*AccountingVoucher, error) {
	return BuildAccountingVoucher(code, func(ref string) *PucAccount {
		if debitAcc != nil && (debitAcc.ID == ref || debitAcc.Code == ref) {
			return debitAcc
		}
		if creditAcc != nil && (creditAcc.ID == ref || creditAcc.Code == ref) {
			return creditAcc
		}
		return nil
	}, in, "contador", createdAt)
}

func isCreditNatureAccount(code, category string) bool {
	if len(code) > 0 {
		switch code[0] {
		case '2', '3', '4':
			return true
		case '1', '5', '6', '7':
			return false
		}
	}
	catLower := strings.ToLower(category)
	return strings.Contains(catLower, "pasivo") ||
		strings.Contains(catLower, "patrimonio") ||
		strings.Contains(catLower, "ingreso")
}

func ComputeAccountBalances(accounts []*PucAccount, vouchers []*AccountingVoucher) []*AccountBalance {
	debits := make(map[string]float64, len(accounts))
	credits := make(map[string]float64, len(accounts))
	byCode := make(map[string]string, len(accounts))
	for _, acc := range accounts {
		byCode[acc.Code] = acc.ID
	}

	for _, v := range vouchers {
		if strings.EqualFold(v.Status, "ANULADO") {
			continue
		}
		for _, ln := range v.EffectiveLines() {
			accID := ln.AccountID
			if accID == "" {
				accID = byCode[ln.AccountCode]
			}
			if ln.Debit > 0 {
				debits[accID] = money.RoundCents(debits[accID] + ln.Debit)
			}
			if ln.Credit > 0 {
				credits[accID] = money.RoundCents(credits[accID] + ln.Credit)
			}
		}
	}

	out := make([]*AccountBalance, 0, len(accounts))
	for _, acc := range accounts {
		d := debits[acc.ID]
		c := credits[acc.ID]
		creditNat := isCreditNatureAccount(acc.Code, acc.Category)
		natureLabel := "Débito"
		net := money.RoundCents(d - c)
		if creditNat {
			natureLabel = "Crédito"
			net = money.RoundCents(c - d)
		}
		out = append(out, &AccountBalance{
			AccountID:    acc.ID,
			Code:         acc.Code,
			Name:         acc.Name,
			Category:     acc.Category,
			Nature:       natureLabel,
			TotalDebits:  d,
			TotalCredits: c,
			NetBalance:   net,
		})
	}
	return out
}

func ComputeFinancialStatements(balances []*AccountBalance) FinancialStatementsSummary {
	var sum FinancialStatementsSummary
	for _, b := range balances {
		sum.TotalDebits = money.RoundCents(sum.TotalDebits + b.TotalDebits)
		sum.TotalCredits = money.RoundCents(sum.TotalCredits + b.TotalCredits)
		classChar := byte('1')
		if len(b.Code) > 0 {
			classChar = b.Code[0]
		}
		switch classChar {
		case '1':
			sum.TotalAssets = money.RoundCents(sum.TotalAssets + b.NetBalance)
		case '2':
			sum.TotalLiabilities = money.RoundCents(sum.TotalLiabilities + b.NetBalance)
		case '3':
			sum.TotalEquity = money.RoundCents(sum.TotalEquity + b.NetBalance)
		case '4':
			sum.TotalRevenue = money.RoundCents(sum.TotalRevenue + b.NetBalance)
		case '5':
			sum.TotalExpenses = money.RoundCents(sum.TotalExpenses + b.NetBalance)
		case '6', '7':
			sum.TotalCosts = money.RoundCents(sum.TotalCosts + b.NetBalance)
		}
	}
	sum.GrossProfit = money.RoundCents(sum.TotalRevenue - sum.TotalCosts)
	sum.NetIncome = money.RoundCents(sum.GrossProfit - sum.TotalExpenses)
	sum.EquityPlusLiabilitiesAndNet = money.RoundCents(sum.TotalLiabilities + sum.TotalEquity + sum.NetIncome)
	sum.EquationDifference = money.RoundCents(sum.TotalAssets - sum.EquityPlusLiabilitiesAndNet)
	sum.TrialBalanceSquared = math.Abs(sum.TotalDebits-sum.TotalCredits) < 0.01
	sum.PatrimonialEquationBalanced = math.Abs(sum.EquationDifference) < 0.01
	return sum
}
