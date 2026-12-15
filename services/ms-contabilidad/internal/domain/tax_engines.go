package domain

import (
	"math"
	"sort"
	"strconv"
	"strings"

	"ms-contabilidad/internal/platform/apperr"
	"ms-contabilidad/internal/platform/money"
)

var dianNitPrimeWeights = []int{3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71}

type NitValidationResult struct {
	RawInput      string `json:"rawInput"`
	BaseNit       string `json:"baseNit"`
	ComputedDV    string `json:"computedDv"`
	ProvidedDV    string `json:"providedDv"`
	FormattedNit  string `json:"formattedNit"`
	Valid         bool   `json:"valid"`
	IsGenericConsumer bool `json:"isGenericConsumer"`
	Message       string `json:"message"`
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
	Format          string  `json:"format"`
	ConceptCode     string  `json:"conceptCode"`
	ConceptName     string  `json:"conceptName"`
	DocType         string  `json:"docType"`
	ThirdPartyNit   string  `json:"thirdPartyNit"`
	NitDV           string  `json:"nitDv"`
	ThirdPartyName  string  `json:"thirdPartyName"`
	DaneCode        string  `json:"daneCode"`
	Municipality    string  `json:"municipality"`
	GrossAmount     float64 `json:"grossAmount"`
	RetainedFuente  float64 `json:"retainedFuente"`
	RetainedIca     float64 `json:"retainedIca"`
	RetainedIva     float64 `json:"retainedIva"`
	NitValid        bool    `json:"nitValid"`
	AuditAlert      string  `json:"auditAlert"`
}

type ExogenaPackageDraft struct {
	Format1001      []ExogenaRow `json:"format1001"`
	Format1007      []ExogenaRow `json:"format1007"`
	Total1001Pagos  float64      `json:"total1001Pagos"`
	Total1001Ret    float64      `json:"total1001Ret"`
	Total1007Ing    float64      `json:"total1007Ing"`
	AlertsCount     int          `json:"alertsCount"`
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

func BuildExogenaDraft(vouchers []*AccountingVoucher, retentions []*TaxRetention) ExogenaPackageDraft {
	map1001 := make(map[string]*ExogenaRow)
	map1007 := make(map[string]*ExogenaRow)

	upsertRow := func(target map[string]*ExogenaRow, format, conceptCode, conceptName, tpName, tpNit, dane string) *ExogenaRow {
		nitRes := ComputeNitDV(tpNit)
		baseNit := nitRes.BaseNit
		if baseNit == "" {
			baseNit = "222222222"
		}
		key := conceptCode + "::" + baseNit
		if existing, ok := target[key]; ok {
			return existing
		}
		muni := ResolveDaneMunicipality(dane)
		docType := "31"
		if nitRes.IsGenericConsumer {
			docType = "43"
			tpName = "CUANTÍAS MENORES"
		} else if len(baseNit) <= 8 || strings.HasPrefix(baseNit, "10") {
			docType = "13"
		}
		alert := ""
		if !nitRes.Valid {
			alert = nitRes.Message
		} else if nitRes.IsGenericConsumer && format == "1001" {
			alert = "Tercero genérico en costos/gastos: requiere identificación real para deducibilidad Art. 771-2 E.T."
		}
		row := &ExogenaRow{
			Format:         format,
			ConceptCode:    conceptCode,
			ConceptName:    conceptName,
			DocType:        docType,
			ThirdPartyNit:  baseNit,
			NitDV:          nitRes.ComputedDV,
			ThirdPartyName: tpName,
			DaneCode:       muni.Code,
			Municipality:   muni.Name,
			NitValid:       nitRes.Valid && !(nitRes.IsGenericConsumer && format == "1001"),
			AuditAlert:     alert,
		}
		target[key] = row
		return row
	}

	for _, v := range vouchers {
		if strings.EqualFold(v.Status, "ANULADO") {
			continue
		}
		for _, ln := range v.EffectiveLines() {
			if len(ln.AccountCode) == 0 {
				continue
			}
			cls := ln.AccountCode[0]
			if (cls == '5' || cls == '6' || strings.HasPrefix(ln.AccountCode, "14")) && ln.Debit > 0 {
				cCode, cName := inferExogena1001Concept(ln.AccountCode)
				r := upsertRow(map1001, "1001", cCode, cName, ln.ThirdPartyName, ln.ThirdPartyNit, "11001")
				r.GrossAmount = money.RoundCents(r.GrossAmount + ln.Debit)
			} else if cls == '4' && ln.Credit > 0 {
				r := upsertRow(map1007, "1007", "4001", "Ingresos brutos actividades ordinarias", ln.ThirdPartyName, ln.ThirdPartyNit, "11001")
				r.GrossAmount = money.RoundCents(r.GrossAmount + ln.Credit)
			}
		}
	}

	for _, ret := range retentions {
		cCode := ret.ConceptCode
		cName := ret.ConceptName
		if cCode == "" {
			cCode = "5007"
			cName = "Compras y Servicios Generales"
		}
		r := upsertRow(map1001, "1001", cCode, cName, ret.ThirdPartyName, ret.ThirdPartyNit, ret.DaneCode)
		if r.GrossAmount < ret.BaseAmount {
			r.GrossAmount = money.RoundCents(ret.BaseAmount)
		}
		switch strings.ToUpper(ret.TaxKind) {
		case "RETEICA":
			r.RetainedIca = money.RoundCents(r.RetainedIca + ret.RetainedAmount)
		case "RETEIVA":
			r.RetainedIva = money.RoundCents(r.RetainedIva + ret.RetainedAmount)
		default:
			r.RetainedFuente = money.RoundCents(r.RetainedFuente + ret.RetainedAmount)
		}
	}

	var out ExogenaPackageDraft
	out.Format1001 = make([]ExogenaRow, 0, len(map1001))
	for _, r := range map1001 {
		out.Format1001 = append(out.Format1001, *r)
		out.Total1001Pagos = money.RoundCents(out.Total1001Pagos + r.GrossAmount)
		out.Total1001Ret = money.RoundCents(out.Total1001Ret + r.RetainedFuente + r.RetainedIca + r.RetainedIva)
		if r.AuditAlert != "" {
			out.AlertsCount++
		}
	}
	sort.Slice(out.Format1001, func(i, j int) bool {
		if out.Format1001[i].ConceptCode != out.Format1001[j].ConceptCode {
			return out.Format1001[i].ConceptCode < out.Format1001[j].ConceptCode
		}
		return out.Format1001[i].GrossAmount > out.Format1001[j].GrossAmount
	})

	out.Format1007 = make([]ExogenaRow, 0, len(map1007))
	for _, r := range map1007 {
		out.Format1007 = append(out.Format1007, *r)
		out.Total1007Ing = money.RoundCents(out.Total1007Ing + r.GrossAmount)
		if r.AuditAlert != "" {
			out.AlertsCount++
		}
	}
	sort.Slice(out.Format1007, func(i, j int) bool {
		return out.Format1007[i].GrossAmount > out.Format1007[j].GrossAmount
	})

	return out
}

type UgppEmployeeInput struct {
	EmployeeName  string  `json:"employeeName"`
	DocNumber     string  `json:"docNumber"`
	BaseSalary    float64 `json:"baseSalary"`
	SalaryExtras  float64 `json:"salaryExtras"`
	NonSalaryPay  float64 `json:"nonSalaryPay"`
}

type UgppAuditInput struct {
	PeriodYM         string              `json:"periodYm"`
	Smmlv            float64             `json:"smmlv"`
	ApplyArt114Exon  bool                `json:"applyArt114Exon"`
	WorkingHoursLaw  int                 `json:"workingHoursLaw"`
	Employees        []UgppEmployeeInput `json:"employees"`
}

type UgppEmployeeResult struct {
	EmployeeName         string  `json:"employeeName"`
	DocNumber            string  `json:"docNumber"`
	SalaryTotal          float64 `json:"salaryTotal"`
	NonSalaryPay         float64 `json:"nonSalaryPay"`
	TotalRemuneration    float64 `json:"totalRemuneration"`
	NonSalaryPct         float64 `json:"nonSalaryPct"`
	Cap40Amount          float64 `json:"cap40Amount"`
	ExcessOver40         float64 `json:"excessOver40"`
	AdjustedIBC          float64 `json:"adjustedIbc"`
	ExoneratedArt114     bool    `json:"exoneratedArt114"`
	EmployerContribEst   float64 `json:"employerContribEst"`
	HourlyValueLaw2101   float64 `json:"hourlyValueLaw2101"`
	Status               string  `json:"status"`
}

type UgppAuditResult struct {
	PeriodYM             string               `json:"periodYm"`
	Smmlv                float64              `json:"smmlv"`
	WorkingHoursMonth    int                  `json:"workingHoursMonth"`
	EmployeesCount       int                  `json:"employeesCount"`
	ExcessAlertsCount    int                  `json:"excessAlertsCount"`
	TotalSalary          float64              `json:"totalSalary"`
	TotalNonSalary       float64              `json:"totalNonSalary"`
	TotalExcessIBC       float64              `json:"totalExcessIbc"`
	TotalAdjustedIBC     float64              `json:"totalAdjustedIbc"`
	TotalEmployerContrib float64              `json:"totalEmployerContrib"`
	Rows                 []UgppEmployeeResult `json:"rows"`
	SuggestedVoucher     []VoucherLineInput   `json:"suggestedVoucher"`
}

func AuditUgppPayroll(in UgppAuditInput) (*UgppAuditResult, error) {
	if len(in.Employees) == 0 {
		return nil, apperr.Validation("Debes incluir al menos un colaborador para ejecutar la auditoría UGPP Ley 1393")
	}
	smmlv := in.Smmlv
	if smmlv <= 0 {
		smmlv = DefaultSmmlvCOP
	}
	hours := in.WorkingHoursLaw
	if hours <= 0 {
		hours = 210
	}

	res := &UgppAuditResult{
		PeriodYM:          strings.TrimSpace(in.PeriodYM),
		Smmlv:             smmlv,
		WorkingHoursMonth: hours,
		EmployeesCount:    len(in.Employees),
		Rows:              make([]UgppEmployeeResult, 0, len(in.Employees)),
	}

	for _, emp := range in.Employees {
		name := strings.TrimSpace(emp.EmployeeName)
		if name == "" {
			name = "Colaborador Nómina"
		}
		sal := money.RoundCents(math.Max(0, emp.BaseSalary) + math.Max(0, emp.SalaryExtras))
		nonSal := money.RoundCents(math.Max(0, emp.NonSalaryPay))
		totalRem := money.RoundCents(sal + nonSal)
		cap40 := math.Round(totalRem * 0.40)
		excess := math.Max(0, nonSal-cap40)
		ibc := math.Max(smmlv, sal+excess)
		nonSalPct := 0.0
		if totalRem > 0 {
			nonSalPct = math.Round((nonSal/totalRem)*1000) / 10
		}

		exon := in.ApplyArt114Exon && sal < (10.0*smmlv)
		// Pensión 12% + ARL ~0.522% + Caja Compensación 4% = 16.522%; si NO está exonerado suma Salud 8.5% + SENA 2% + ICBF 3% (+13.5% = 30.022%)
		empRate := 0.30022
		if exon {
			empRate = 0.16522
		}
		empContrib := math.Round(ibc * empRate)
		hourlyVal := 0.0
		if hours > 0 {
			hourlyVal = math.Round(sal / float64(hours))
		}
		status := "CONFORME LEY 1393"
		if excess > 0 {
			status = "EXCESO TOPE 40% UGPP"
			res.ExcessAlertsCount++
		}

		res.TotalSalary = money.RoundCents(res.TotalSalary + sal)
		res.TotalNonSalary = money.RoundCents(res.TotalNonSalary + nonSal)
		res.TotalExcessIBC = money.RoundCents(res.TotalExcessIBC + excess)
		res.TotalAdjustedIBC = money.RoundCents(res.TotalAdjustedIBC + ibc)
		res.TotalEmployerContrib = money.RoundCents(res.TotalEmployerContrib + empContrib)

		res.Rows = append(res.Rows, UgppEmployeeResult{
			EmployeeName:       name,
			DocNumber:          strings.TrimSpace(emp.DocNumber),
			SalaryTotal:        sal,
			NonSalaryPay:       nonSal,
			TotalRemuneration:  totalRem,
			NonSalaryPct:       nonSalPct,
			Cap40Amount:        cap40,
			ExcessOver40:       excess,
			AdjustedIBC:        ibc,
			ExoneratedArt114:   exon,
			EmployerContribEst: empContrib,
			HourlyValueLaw2101: hourlyVal,
			Status:             status,
		})
	}

	totalPayrollPayable := money.RoundCents(res.TotalSalary + res.TotalNonSalary)
	if totalPayrollPayable > 0 {
		lines := []VoucherLineInput{
			{
				AccountID:   "510506",
				Description: "Causación devengados salariales auditados UGPP",
				Debit:       res.TotalSalary,
				Credit:      0,
			},
		}
		if res.TotalNonSalary > 0 {
			lines = append(lines, VoucherLineInput{
				AccountID:   "510527",
				Description: "Auxilios y pagos no constitutivos de salario",
				Debit:       res.TotalNonSalary,
				Credit:      0,
			})
		}
		if res.TotalEmployerContrib > 0 {
			lines = append(lines,
				VoucherLineInput{
					AccountID:   "510570",
					Description: "Gasto aportes seguridad social y parafiscales sobre IBC ajustado",
					Debit:       res.TotalEmployerContrib,
					Credit:      0,
				},
				VoucherLineInput{
					AccountID:   "237005",
					Description: "Pasivo PILA seguridad social y parafiscales UGPP",
					Debit:       0,
					Credit:      res.TotalEmployerContrib,
				},
			)
		}
		lines = append(lines, VoucherLineInput{
			AccountID:   "250505",
			Description: "Salarios y remuneraciones por pagar a trabajadores",
			Debit:       0,
			Credit:      totalPayrollPayable,
		})
		res.SuggestedVoucher = lines
	}

	return res, nil
}

type RstSimulationInput struct {
	ActivityGroup          string  `json:"activityGroup"`
	AnnualGrossIncome      float64 `json:"annualGrossIncome"`
	AnnualCostsAndExpenses float64 `json:"annualCostsAndExpenses"`
	AnnualEmployerPension  float64 `json:"annualEmployerPension"`
	IcaRatePerMil          float64 `json:"icaRatePerMil"`
	UvtValue               float64 `json:"uvtValue"`
}

type RstSimulationResult struct {
	ActivityGroup             string  `json:"activityGroup"`
	UvtValue                  float64 `json:"uvtValue"`
	GrossIncomeUvt            float64 `json:"grossIncomeUvt"`
	EligibleForRst            bool    `json:"eligibleForRst"`
	IneligibilityReason       string  `json:"ineligibilityReason"`
	OrdinaryTaxableProfit     float64 `json:"ordinaryTaxableProfit"`
	OrdinaryIncomeTax35       float64 `json:"ordinaryIncomeTax35"`
	OrdinaryIcaTax            float64 `json:"ordinaryIcaTax"`
	OrdinaryTotalTax          float64 `json:"ordinaryTotalTax"`
	OrdinaryEffectivePct      float64 `json:"ordinaryEffectivePct"`
	RstAppliedRatePct         float64 `json:"rstAppliedRatePct"`
	RstGrossTax               float64 `json:"rstGrossTax"`
	RstPensionDiscount        float64 `json:"rstPensionDiscount"`
	RstNetTax                 float64 `json:"rstNetTax"`
	RstEffectivePct           float64 `json:"rstEffectivePct"`
	AnnualSavingsWithRst      float64 `json:"annualSavingsWithRst"`
	RecommendedRegime         string  `json:"recommendedRegime"`
	RecommendationExplanation string  `json:"recommendationExplanation"`
}

func resolveRstRatePct(group string, uvtIncome float64) (ratePct float64, eligible bool, reason string) {
	g := strings.ToUpper(strings.TrimSpace(group))
	if g == "GRUPO_3" && uvtIncome > 12000 {
		return 0, false, "Supera el tope especial de 12.000 UVT anuales para servicios profesionales y consultoría (Ley 2277 / Sentencia C-540)"
	}
	if uvtIncome > 100000 {
		return 0, false, "Supera el tope máximo general de 100.000 UVT de ingresos brutos anuales del Régimen Simple"
	}

	switch g {
	case "GRUPO_1": // Tiendas pequeñas, minimercados, peluquería
		switch {
		case uvtIncome <= 6000:
			return 1.2, true, ""
		case uvtIncome <= 15000:
			return 2.8, true, ""
		case uvtIncome <= 30000:
			return 4.4, true, ""
		default:
			return 5.6, true, ""
		}
	case "GRUPO_3": // Servicios profesionales, consultoría, científicos
		if uvtIncome <= 6000 {
			return 7.3, true, ""
		}
		return 8.3, true, ""
	case "GRUPO_4": // Expendio de comidas y bebidas
		switch {
		case uvtIncome <= 6000:
			return 3.1, true, ""
		case uvtIncome <= 15000:
			return 3.4, true, ""
		case uvtIncome <= 30000:
			return 4.0, true, ""
		default:
			return 4.5, true, ""
		}
	default: // GRUPO_2: Comercio al por mayor/menor, servicios técnicos, industria
		switch {
		case uvtIncome <= 6000:
			return 1.6, true, ""
		case uvtIncome <= 15000:
			return 2.0, true, ""
		case uvtIncome <= 30000:
			return 3.5, true, ""
		default:
			return 4.5, true, ""
		}
	}
}

func CompareOrdinaryVsRst(in RstSimulationInput) (*RstSimulationResult, error) {
	if !money.IsFinite(in.AnnualGrossIncome) || in.AnnualGrossIncome <= 0 {
		return nil, apperr.Validation("Los ingresos brutos anuales deben ser mayores a cero")
	}
	uvt := in.UvtValue
	if uvt <= 0 {
		uvt = DefaultUvtCOP
	}
	icaPerMil := in.IcaRatePerMil
	if icaPerMil <= 0 {
		icaPerMil = 9.66
	}
	costs := math.Max(0, in.AnnualCostsAndExpenses)
	pension := math.Max(0, in.AnnualEmployerPension)

	incomeUvt := math.Round((in.AnnualGrossIncome/uvt)*100) / 100
	ordinaryIca := math.Round(in.AnnualGrossIncome * (icaPerMil / 1000.0))
	taxableProfit := math.Max(0, in.AnnualGrossIncome-costs-ordinaryIca)
	ordinaryRenta := math.Round(taxableProfit * 0.35)
	ordinaryTotal := ordinaryRenta + ordinaryIca
	ordEff := math.Round((ordinaryTotal/in.AnnualGrossIncome)*10000) / 100

	rstRate, eligible, reason := resolveRstRatePct(in.ActivityGroup, incomeUvt)
	res := &RstSimulationResult{
		ActivityGroup:         strings.ToUpper(strings.TrimSpace(in.ActivityGroup)),
		UvtValue:              uvt,
		GrossIncomeUvt:        incomeUvt,
		EligibleForRst:        eligible,
		IneligibilityReason:   reason,
		OrdinaryTaxableProfit: taxableProfit,
		OrdinaryIncomeTax35:   ordinaryRenta,
		OrdinaryIcaTax:        ordinaryIca,
		OrdinaryTotalTax:      ordinaryTotal,
		OrdinaryEffectivePct:  ordEff,
		RstAppliedRatePct:     rstRate,
	}

	if !eligible {
		res.RecommendedRegime = "RÉGIMEN ORDINARIO"
		res.RecommendationExplanation = reason
		return res, nil
	}

	rstGross := math.Round(in.AnnualGrossIncome * (rstRate / 100.0))
	// El ICA consolidado municipal (~0.7% del ingreso) no puede ser descontado por aportes de pensión
	minMunicipalIcaFloor := math.Round(in.AnnualGrossIncome * (icaPerMil / 1000.0))
	maxPensionDiscount := math.Max(0, rstGross-minMunicipalIcaFloor)
	appliedPensionDisc := math.Min(pension, maxPensionDiscount)
	rstNet := math.Max(minMunicipalIcaFloor, rstGross-appliedPensionDisc)
	rstEff := math.Round((rstNet/in.AnnualGrossIncome)*10000) / 100
	savings := ordinaryTotal - rstNet

	res.RstGrossTax = rstGross
	res.RstPensionDiscount = appliedPensionDisc
	res.RstNetTax = rstNet
	res.RstEffectivePct = rstEff
	res.AnnualSavingsWithRst = savings

	if savings > 0 {
		res.RecommendedRegime = "RÉGIMEN SIMPLE (RST)"
		res.RecommendationExplanation = "El Régimen Simple unifica Renta e ICA sobre ingresos brutos con menor carga efectiva frente al 35% sobre utilidad del Régimen Ordinario."
	} else {
		res.RecommendedRegime = "RÉGIMEN ORDINARIO"
		res.RecommendationExplanation = "Debido al margen operativo reducido (altos costos y gastos deducibles), el Régimen Ordinario sobre utilidad neta resulta más favorable que tributar sobre ingresos brutos."
	}
	return res, nil
}

type SanctionCalcInput struct {
	SanctionType      string  `json:"sanctionType"`
	TaxAmountDue      float64 `json:"taxAmountDue"`
	GrossIncomeFallback float64 `json:"grossIncomeFallback"`
	MonthsLate        int     `json:"monthsLate"`
	Art640Factor      float64 `json:"art640Factor"`
	UvtValue          float64 `json:"uvtValue"`
}

type SanctionCalcResult struct {
	SanctionType        string  `json:"sanctionType"`
	NormativeBasis      string  `json:"normativeBasis"`
	UvtValue            float64 `json:"uvtValue"`
	MinimumSanction10Uvt float64 `json:"minimumSanction10Uvt"`
	BaseCalculated      float64 `json:"baseCalculated"`
	Art640FactorApplied float64 `json:"art640FactorApplied"`
	AfterArt640         float64 `json:"afterArt640"`
	MinimumFloorApplied bool    `json:"minimumFloorApplied"`
	FinalPayable490     float64 `json:"finalPayable490"`
}

func roundToThousand490(v float64) float64 {
	return math.Round(v/1000.0) * 1000.0
}

func CalculateDianSanction(in SanctionCalcInput) (*SanctionCalcResult, error) {
	uvt := in.UvtValue
	if uvt <= 0 {
		uvt = DefaultUvtCOP
	}
	minSanction := math.Round(10.0 * uvt)
	factor := in.Art640Factor
	if factor != 0.50 && factor != 0.75 {
		factor = 1.0
	}

	sType := strings.ToUpper(strings.TrimSpace(in.SanctionType))
	months := in.MonthsLate
	if months < 1 {
		months = 1
	}
	taxDue := math.Max(0, in.TaxAmountDue)
	grossInc := math.Max(0, in.GrossIncomeFallback)

	var baseCalc float64
	var norm string

	switch sType {
	case "EXTEMPORANEIDAD_EMPLAZAMIENTO":
		norm = "Art. 642 E.T. (Extemporaneidad posterior a emplazamiento: 10% por mes o fracción, tope 200%)"
		if taxDue > 0 {
			pct := math.Min(2.0, 0.10*float64(months))
			baseCalc = taxDue * pct
		} else {
			pct := math.Min(0.10, 0.01*float64(months))
			baseCalc = grossInc * pct
		}
	case "CORRECCION_VOLUNTARIA":
		norm = "Art. 644 Num. 1 E.T. (Corrección voluntaria antes de emplazamiento: 10% del mayor valor)"
		baseCalc = taxDue * 0.10
	case "CORRECCION_EMPLAZAMIENTO":
		norm = "Art. 644 Num. 2 E.T. (Corrección posterior a emplazamiento: 20% del mayor valor)"
		baseCalc = taxDue * 0.20
	default:
		sType = "EXTEMPORANEIDAD_VOLUNTARIA"
		norm = "Art. 641 E.T. (Extemporaneidad antes de emplazamiento: 5% por mes o fracción, tope 100%)"
		if taxDue > 0 {
			pct := math.Min(1.0, 0.05*float64(months))
			baseCalc = taxDue * pct
		} else {
			pct := math.Min(0.05, 0.005*float64(months))
			baseCalc = grossInc * pct
		}
	}

	baseCalc = math.Round(baseCalc)
	after640 := math.Round(baseCalc * factor)
	floorApplied := false
	effective := after640
	if effective < minSanction {
		effective = minSanction
		floorApplied = true
	}
	final490 := roundToThousand490(effective)
	if final490 < roundToThousand490(minSanction) {
		final490 = roundToThousand490(minSanction)
	}

	return &SanctionCalcResult{
		SanctionType:         sType,
		NormativeBasis:       norm,
		UvtValue:             uvt,
		MinimumSanction10Uvt: minSanction,
		BaseCalculated:       baseCalc,
		Art640FactorApplied:  factor,
		AfterArt640:          after640,
		MinimumFloorApplied:  floorApplied,
		FinalPayable490:      final490,
	}, nil
}
