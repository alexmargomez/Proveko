package domain

import (
	"math"
	"ms-contabilidad/internal/platform/apperr"
	"ms-contabilidad/internal/platform/money"
	"strings"
)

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
