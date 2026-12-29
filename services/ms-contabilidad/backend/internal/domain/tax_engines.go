package domain

import (
	"math"
	"ms-contabilidad/internal/platform/apperr"
	"ms-contabilidad/internal/platform/money"
	"strconv"
	"strings"
)

var dianNitPrimeWeights = []int{3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71}

type NitValidationResult struct {
	RawInput          string `json:"rawInput"`
	BaseNit           string `json:"baseNit"`
	ComputedDV        string `json:"computedDv"`
	ProvidedDV        string `json:"providedDv"`
	FormattedNit      string `json:"formattedNit"`
	Valid             bool   `json:"valid"`
	IsGenericConsumer bool   `json:"isGenericConsumer"`
	Message           string `json:"message"`
}

func ComputeNitDV(raw string) NitValidationResult {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return NitValidationResult{
			RawInput: raw,
			Valid:    false,
			Message:  "Ingrese un número de identificación o NIT",
		}
	}

	var providedDV string
	basePart := trimmed
	if hyphenIdx := strings.LastIndex(trimmed, "-"); hyphenIdx > 0 && hyphenIdx < len(trimmed)-1 {
		candDV := strings.TrimSpace(trimmed[hyphenIdx+1:])
		if len(candDV) == 1 && candDV[0] >= '0' && candDV[0] <= '9' {
			providedDV = candDV
			basePart = trimmed[:hyphenIdx]
		}
	}

	var digitsBuilder strings.Builder
	for i := 0; i < len(basePart); i++ {
		if basePart[i] >= '0' && basePart[i] <= '9' {
			digitsBuilder.WriteByte(basePart[i])
		}
	}
	digits := digitsBuilder.String()
	if len(digits) < 5 || len(digits) > 15 {
		return NitValidationResult{
			RawInput: raw,
			BaseNit:  digits,
			Valid:    false,
			Message:  "El NIT o documento debe contener entre 5 y 15 dígitos base",
		}
	}

	if strings.HasPrefix(digits, "222222222") {
		return NitValidationResult{
			RawInput:          raw,
			BaseNit:           "222222222",
			ComputedDV:        "",
			ProvidedDV:        providedDV,
			FormattedNit:      "222222222",
			Valid:             true,
			IsGenericConsumer: true,
			Message:           "Tercero cuantías menores / consumidor final (Exógena 222222222)",
		}
	}

	sum := 0
	n := len(digits)
	for i := 0; i < n; i++ {
		digit := int(digits[n-1-i] - '0')
		sum += digit * dianNitPrimeWeights[i]
	}
	rem := sum % 11
	dvNum := rem
	if rem > 1 {
		dvNum = 11 - rem
	}
	dvStr := strconv.Itoa(dvNum)
	formatted := digits + "-" + dvStr
	valid := providedDV == "" || providedDV == dvStr
	msg := "Dígito de verificación DIAN Módulo 11 válido (" + formatted + ")"
	if !valid {
		msg = "Dígito de verificación incorrecto: ingresó -" + providedDV + " pero corresponde -" + dvStr
	}

	return NitValidationResult{
		RawInput:     raw,
		BaseNit:      digits,
		ComputedDV:   dvStr,
		ProvidedDV:   providedDV,
		FormattedNit: formatted,
		Valid:        valid,
		Message:      msg,
	}
}

type DaneMunicipality struct {
	Code       string `json:"code"`
	Name       string `json:"name"`
	Department string `json:"department"`
}

func OfficialDaneMunicipalities() []DaneMunicipality {
	return []DaneMunicipality{
		{Code: "11001", Name: "Bogotá D.C.", Department: "Bogotá D.C."},
		{Code: "05001", Name: "Medellín", Department: "Antioquia"},
		{Code: "76001", Name: "Cali", Department: "Valle del Cauca"},
		{Code: "08001", Name: "Barranquilla", Department: "Atlántico"},
		{Code: "68001", Name: "Bucaramanga", Department: "Santander"},
		{Code: "13001", Name: "Cartagena de Indias", Department: "Bolívar"},
		{Code: "66001", Name: "Pereira", Department: "Risaralda"},
		{Code: "17001", Name: "Manizales", Department: "Caldas"},
		{Code: "73001", Name: "Ibagué", Department: "Tolima"},
		{Code: "54001", Name: "Cúcuta", Department: "Norte de Santander"},
		{Code: "50001", Name: "Villavicencio", Department: "Meta"},
		{Code: "47001", Name: "Santa Marta", Department: "Magdalena"},
		{Code: "41001", Name: "Neiva", Department: "Huila"},
		{Code: "52001", Name: "Pasto", Department: "Nariño"},
		{Code: "15001", Name: "Tunja", Department: "Boyacá"},
		{Code: "63001", Name: "Armenia", Department: "Quindío"},
		{Code: "20001", Name: "Valledupar", Department: "Cesar"},
		{Code: "23001", Name: "Montería", Department: "Córdoba"},
	}
}

func ResolveDaneMunicipality(codeOrCity string) DaneMunicipality {
	q := strings.ToLower(strings.TrimSpace(codeOrCity))
	list := OfficialDaneMunicipalities()
	for _, m := range list {
		if strings.ToLower(m.Code) == q || strings.Contains(strings.ToLower(m.Name), q) && q != "" {
			return m
		}
	}
	return list[0]
}

func NewTaxRetention(code string, in CreateRetentionInput, createdBy, createdAt string) (*TaxRetention, error) {
	tpName := strings.TrimSpace(in.ThirdPartyName)
	if tpName == "" {
		return nil, apperr.Validation("El nombre o razón social del tercero retenido es obligatorio")
	}
	nitCheck := ComputeNitDV(in.ThirdPartyNit)
	if nitCheck.BaseNit == "" {
		return nil, apperr.Validation("El NIT o documento del tercero es obligatorio y debe ser numérico")
	}
	if !money.IsFinite(in.BaseAmount) || in.BaseAmount <= 0 {
		return nil, apperr.Validation("La base gravable de retención debe ser mayor a cero")
	}
	if !money.IsFinite(in.RatePct) || in.RatePct <= 0 || in.RatePct > 100 {
		return nil, apperr.Validation("La tarifa de retención debe estar entre 0.01% y 100%")
	}
	periodYM, err := ValidatePeriodYM(in.PeriodYM, createdAt)
	if err != nil {
		return nil, err
	}

	kind := strings.ToUpper(strings.TrimSpace(in.TaxKind))
	if kind == "" {
		kind = "RETEFUENTE"
	}
	cCode := strings.TrimSpace(in.ConceptCode)
	if cCode == "" {
		cCode = "5007"
	}
	cName := strings.TrimSpace(in.ConceptName)
	if cName == "" {
		cName = "Compras y Servicios Generales"
	}
	muni := ResolveDaneMunicipality(in.DaneCode)
	base := money.RoundCents(in.BaseAmount)
	retained := math.Round(base * (in.RatePct / 100.0))
	author := strings.TrimSpace(createdBy)
	if author == "" {
		author = "contador"
	}

	return &TaxRetention{
		ID:             code,
		Code:           code,
		TaxKind:        kind,
		ConceptCode:    cCode,
		ConceptName:    cName,
		ThirdPartyName: tpName,
		ThirdPartyNit:  nitCheck.BaseNit,
		NitDV:          nitCheck.ComputedDV,
		DaneCode:       muni.Code,
		Municipality:   muni.Name,
		PeriodYM:       periodYM,
		BaseAmount:     base,
		RatePct:        in.RatePct,
		RetainedAmount: retained,
		CreatedBy:      author,
		CreatedAt:      createdAt,
	}, nil
}

func NewWorkingPaper(code string, in CreateWorkingPaperInput, createdBy, createdAt string) (*WorkingPaper, error) {
	pType := strings.ToUpper(strings.TrimSpace(in.PaperType))
	if pType == "" {
		return nil, apperr.Validation("El tipo de papel de trabajo es obligatorio")
	}
	title := strings.TrimSpace(in.Title)
	if title == "" {
		return nil, apperr.Validation("El título del papel de trabajo es obligatorio")
	}
	periodYM, err := ValidatePeriodYM(in.PeriodYM, createdAt)
	if err != nil {
		return nil, err
	}
	author := strings.TrimSpace(createdBy)
	if author == "" {
		author = "contador"
	}
	payload := in.Payload
	if payload == nil {
		payload = map[string]any{}
	}
	return &WorkingPaper{
		ID:            code,
		Code:          code,
		PaperType:     pType,
		Title:         title,
		PeriodYM:      periodYM,
		ThirdPartyNit: strings.TrimSpace(in.ThirdPartyNit),
		SummaryValue:  money.RoundCents(in.SummaryValue),
		Verdict:       strings.TrimSpace(in.Verdict),
		Payload:       payload,
		CreatedBy:     author,
		CreatedAt:     createdAt,
	}, nil
}

type ExogenaRow struct {
	Format         string  `json:"format"`
	ConceptCode    string  `json:"conceptCode"`
	ConceptName    string  `json:"conceptName"`
	DocType        string  `json:"docType"`
	ThirdPartyNit  string  `json:"thirdPartyNit"`
	NitDV          string  `json:"nitDv"`
	ThirdPartyName string  `json:"thirdPartyName"`
	DaneCode       string  `json:"daneCode"`
	Municipality   string  `json:"municipality"`
	GrossAmount    float64 `json:"grossAmount"`
	RetainedFuente float64 `json:"retainedFuente"`
	RetainedIca    float64 `json:"retainedIca"`
	RetainedIva    float64 `json:"retainedIva"`
	NitValid       bool    `json:"nitValid"`
	AuditAlert     string  `json:"auditAlert"`
}

type ExogenaPackageDraft struct {
	Format1001     []ExogenaRow `json:"format1001"`
	Format1007     []ExogenaRow `json:"format1007"`
	Total1001Pagos float64      `json:"total1001Pagos"`
	Total1001Ret   float64      `json:"total1001Ret"`
	Total1007Ing   float64      `json:"total1007Ing"`
	AlertsCount    int          `json:"alertsCount"`
}

func inferExogena1001Concept(pucCode string) (string, string) {
	switch {
	case strings.HasPrefix(pucCode, "5105"), strings.HasPrefix(pucCode, "5205"):
		return "5001", "Salarios y demás pagos laborales"
	case strings.HasPrefix(pucCode, "5110"), strings.HasPrefix(pucCode, "5210"):
		return "5002", "Honorarios"
	case strings.HasPrefix(pucCode, "5120"), strings.HasPrefix(pucCode, "5220"):
		return "5005", "Arrendamientos"
	case strings.HasPrefix(pucCode, "5135"), strings.HasPrefix(pucCode, "5235"):
		return "5004", "Servicios"
	case strings.HasPrefix(pucCode, "14"), strings.HasPrefix(pucCode, "61"):
		return "5007", "Compra de activos movibles / inventarios"
	default:
		return "5016", "Demás costos y deducciones"
	}
}
