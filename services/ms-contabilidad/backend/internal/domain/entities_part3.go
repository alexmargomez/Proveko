package domain

import (
	"math"
	"ms-contabilidad/internal/platform/money"
	"strings"
)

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
