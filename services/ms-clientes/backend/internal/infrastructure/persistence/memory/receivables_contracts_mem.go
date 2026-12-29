package memory

import (
	"context"
	"ms-clientes/internal/domain"
	"ms-clientes/internal/platform/authguard"
	"ms-clientes/internal/platform/apperr"
	"strings"
	"time"
)

func (r *Repository) ResolveCommercialTerms(ctx context.Context, dbName, customerID, contractID string) (domain.CommercialTerms, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureSeeded(dbName)

	var cust *domain.Customer
	if cleanCust := strings.TrimSpace(customerID); cleanCust != "" {
		for i := range st.customers {
			if st.customers[i].ID == cleanCust {
				cp := st.customers[i].Clone()
				cust = &cp
				break
			}
		}
		if cust == nil {
			return domain.CommercialTerms{}, apperr.NotFound("Cliente no encontrado")
		}
	}

	var cnt *domain.Contract
	effectiveCntID := strings.TrimSpace(contractID)
	if effectiveCntID != "" {
		for i := range st.contracts {
			if st.contracts[i].ID == effectiveCntID {
				cp := st.contracts[i].Clone()
				cnt = &cp
				break
			}
		}
		if cnt == nil {
			return domain.CommercialTerms{}, apperr.NotFound("Contrato comercial no encontrado")
		}
	} else if cust != nil && cust.ContractID != "" {
		for i := range st.contracts {
			if st.contracts[i].ID == cust.ContractID {
				cp := st.contracts[i].Clone()
				cnt = &cp
				break
			}
		}
	}

	var discountPct float64
	tariffID := ""
	if cnt != nil && cnt.TariffID != "" {
		tariffID = cnt.TariffID
	} else if cust != nil && cust.TariffID != "" {
		tariffID = cust.TariffID
	}
	if tariffID != "" {
		for i := range st.tariffs {
			if st.tariffs[i].ID == tariffID {
				discountPct = st.tariffs[i].DiscountPct
				break
			}
		}
	}

	var out domain.CommercialTerms
	if cust != nil {
		out.CustomerID = cust.ID
		out.CustomerName = cust.Name
		out.CustomerNit = cust.Nit
		out.CustomerPhone = cust.Phone
		out.CustomerAddress = cust.Address
	} else if cnt != nil {
		out.CustomerName = cnt.Name
		out.CustomerNit = cnt.EntityNit
	}
	if cnt != nil {
		out.ContractID = cnt.ID
		out.ContractCode = cnt.Code
	}
	out.DiscountPct = discountPct
	return out, nil
}

func (r *Repository) ApplyReceivableDelta(ctx context.Context, dbName string, in domain.ReceivableDeltaInput, enforceCreditLimit bool) (domain.ReceivableDeltaResult, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureSeeded(dbName)
	if in.IdempotencyKey != "" {
		if cached, ok := st.idemDeltas[in.IdempotencyKey]; ok {
			return cached, nil
		}
	}

	validated, err := domain.ValidateReceivableDelta(in)
	if err != nil {
		return domain.ReceivableDeltaResult{}, err
	}

	custIdx := -1
	if validated.CustomerID != "" {
		for i := range st.customers {
			if st.customers[i].ID == validated.CustomerID {
				custIdx = i
				break
			}
		}
		if custIdx < 0 {
			return domain.ReceivableDeltaResult{}, apperr.NotFound("Cliente no encontrado")
		}
		if err := domain.EvaluateCreditLimit(st.customers[custIdx], validated.DebtDelta, enforceCreditLimit); err != nil {
			return domain.ReceivableDeltaResult{}, err
		}
	}

	effectiveContractID := validated.ContractID
	if effectiveContractID == "" && validated.ContractConsumedDelta != 0 && custIdx >= 0 {
		effectiveContractID = st.customers[custIdx].ContractID
	}

	cntIdx := -1
	if effectiveContractID != "" {
		for i := range st.contracts {
			if st.contracts[i].ID == effectiveContractID {
				cntIdx = i
				break
			}
		}
		if cntIdx < 0 && validated.ContractID != "" {
			return domain.ReceivableDeltaResult{}, apperr.NotFound("Contrato comercial no encontrado")
		}
		if cntIdx >= 0 {
			if err := domain.EvaluateContractCeiling(st.contracts[cntIdx], validated.ContractConsumedDelta); err != nil {
				return domain.ReceivableDeltaResult{}, err
			}
		}
	}

	var res domain.ReceivableDeltaResult
	res.Ok = true

	if custIdx >= 0 {
		st.customers[custIdx].CurrentDebt = domain.ComputeUpdatedDebt(st.customers[custIdx].CurrentDebt, validated.DebtDelta)
		res.CustomerName = st.customers[custIdx].Name
		res.CustomerNit = st.customers[custIdx].Nit
		res.UpdatedDebt = st.customers[custIdx].CurrentDebt

		if validated.DebtDelta != 0 {
			lookupInvID := validated.InvoiceID
			if lookupInvID == "" {
				lookupInvID = validated.InvoiceNumber
			}
			recIdx := -1
			var existingRec *domain.Receivable
			if lookupInvID != "" {
				for i := range st.receivables {
					if st.receivables[i].InvoiceID == lookupInvID {
						recIdx = i
						cp := st.receivables[i].Clone()
						existingRec = &cp
						break
					}
				}
			}
			nextRec := domain.BuildOrUpdateReceivable(existingRec, st.customers[custIdx], validated, time.Now())
			if nextRec != nil {
				if recIdx >= 0 {
					st.receivables[recIdx] = nextRec.Clone()
				} else {
					st.receivables = append([]domain.Receivable{nextRec.Clone()}, st.receivables...)
				}
			}
		}
	} else if cntIdx >= 0 {
		res.CustomerName = st.contracts[cntIdx].Name
		res.CustomerNit = st.contracts[cntIdx].EntityNit
	}

	if cntIdx >= 0 && validated.ContractConsumedDelta != 0 {
		consumed, avail := domain.ComputeUpdatedContractBalances(
			st.contracts[cntIdx].BudgetCeiling,
			st.contracts[cntIdx].ConsumedAmount,
			validated.ContractConsumedDelta,
		)
		st.contracts[cntIdx].ConsumedAmount = consumed
		st.contracts[cntIdx].AvailableBalance = avail
	}

	if validated.IdempotencyKey != "" {
		st.idemDeltas[validated.IdempotencyKey] = res
	}
	return res, nil
}
