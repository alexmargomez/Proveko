package domain

import (
	"math"
	"ms-contabilidad/internal/platform/apperr"
	"ms-contabilidad/internal/platform/money"
	"sort"
	"strings"
)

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
	EmployeeName string  `json:"employeeName"`
	DocNumber    string  `json:"docNumber"`
	BaseSalary   float64 `json:"baseSalary"`
	SalaryExtras float64 `json:"salaryExtras"`
	NonSalaryPay float64 `json:"nonSalaryPay"`
}

type UgppAuditInput struct {
	PeriodYM        string              `json:"periodYm"`
	Smmlv           float64             `json:"smmlv"`
	ApplyArt114Exon bool                `json:"applyArt114Exon"`
	WorkingHoursLaw int                 `json:"workingHoursLaw"`
	Employees       []UgppEmployeeInput `json:"employees"`
}

type UgppEmployeeResult struct {
	EmployeeName       string  `json:"employeeName"`
	DocNumber          string  `json:"docNumber"`
	SalaryTotal        float64 `json:"salaryTotal"`
	NonSalaryPay       float64 `json:"nonSalaryPay"`
	TotalRemuneration  float64 `json:"totalRemuneration"`
	NonSalaryPct       float64 `json:"nonSalaryPct"`
	Cap40Amount        float64 `json:"cap40Amount"`
	ExcessOver40       float64 `json:"excessOver40"`
	AdjustedIBC        float64 `json:"adjustedIbc"`
	ExoneratedArt114   bool    `json:"exoneratedArt114"`
	EmployerContribEst float64 `json:"employerContribEst"`
	HourlyValueLaw2101 float64 `json:"hourlyValueLaw2101"`
	Status             string  `json:"status"`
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
