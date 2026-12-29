package domain

import (
	"math"
	"ms-contabilidad/internal/platform/apperr"
	"ms-contabilidad/internal/platform/money"
	"strings"
)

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
	SanctionType        string  `json:"sanctionType"`
	TaxAmountDue        float64 `json:"taxAmountDue"`
	GrossIncomeFallback float64 `json:"grossIncomeFallback"`
	MonthsLate          int     `json:"monthsLate"`
	Art640Factor        float64 `json:"art640Factor"`
	UvtValue            float64 `json:"uvtValue"`
}

type SanctionCalcResult struct {
	SanctionType         string  `json:"sanctionType"`
	NormativeBasis       string  `json:"normativeBasis"`
	UvtValue             float64 `json:"uvtValue"`
	MinimumSanction10Uvt float64 `json:"minimumSanction10Uvt"`
	BaseCalculated       float64 `json:"baseCalculated"`
	Art640FactorApplied  float64 `json:"art640FactorApplied"`
	AfterArt640          float64 `json:"afterArt640"`
	MinimumFloorApplied  bool    `json:"minimumFloorApplied"`
	FinalPayable490      float64 `json:"finalPayable490"`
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
