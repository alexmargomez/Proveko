package memory

import (
	"context"
	"ms-contabilidad/internal/domain"
	"ms-contabilidad/internal/platform/authguard"
	"ms-contabilidad/internal/platform/apperr"
	"ms-contabilidad/internal/platform/money"
	"strings"
	"time"
)

func (r *Repository) CreateRetention(ctx context.Context, dbName, idemKey, createdBy string, in domain.CreateRetentionInput) (*domain.TaxRetention, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	b := r.ensureSeededLocked(dbName)
	if idemKey != "" {
		if cached, ok := b.idemRetentions[idemKey]; ok {
			return cached.Clone(), nil
		}
	}

	now := time.Now().UTC().Format("2006-01-02 15:04")
	if _, err := domain.NewTaxRetention("TMP", in, createdBy, now); err != nil {
		return nil, err
	}

	code := r.seq.Next(dbName, domain.RetentionSeqPrefix, seqStartFor(dbName, domain.RetentionSeqStart))
	ret, err := domain.NewTaxRetention(code, in, createdBy, now)
	if err != nil {
		return nil, err
	}

	if in.AutoPostPuc {
		if _, closed := b.closedPeriods[ret.PeriodYM]; !closed {
			expenseCode := "511025"
			taxCode := "236515"
			if ret.ConceptCode == "5007" {
				expenseCode = "143505"
				taxCode = "236540"
			} else if ret.ConceptCode == "5004" {
				expenseCode = "513530"
				taxCode = "236525"
			} else if ret.ConceptCode == "5005" {
				expenseCode = "512010"
				taxCode = "236540"
			}
			if strings.EqualFold(ret.TaxKind, "RETEICA") {
				taxCode = "236805"
			}
			netPayable := money.RoundCents(ret.BaseAmount - ret.RetainedAmount)
			resolveAcc := func(ref string) *domain.PucAccount {
				for _, acc := range b.accounts {
					if acc.ID == ref || acc.Code == ref {
						return acc
					}
				}
				return nil
			}
			vCode := r.seq.Next(dbName, domain.VoucherSeqPrefix, seqStartFor(dbName, domain.VoucherSeqStart))
			v, vErr := domain.BuildAccountingVoucher(vCode, resolveAcc, domain.CreateVoucherInput{
				VoucherType:    "CC",
				PeriodYM:       ret.PeriodYM,
				ThirdPartyName: ret.ThirdPartyName,
				ThirdPartyNit:  ret.ThirdPartyNit,
				Concept:        "Causación automática " + ret.ConceptName + " (" + ret.Code + ")",
				Lines: []domain.VoucherLineInput{
					{AccountID: expenseCode, Debit: ret.BaseAmount, Credit: 0, Description: ret.ConceptName},
					{AccountID: taxCode, Debit: 0, Credit: ret.RetainedAmount, Description: ret.TaxKind + " practicada"},
					{AccountID: "220505", Debit: 0, Credit: netPayable, Description: "Saldo neto por pagar a tercero"},
				},
			}, createdBy, now)
			if vErr == nil && v != nil {
				ret.VoucherCode = v.Code
				b.vouchers = append([]*domain.AccountingVoucher{v.Clone()}, b.vouchers...)
			}
		}
	}

	b.retentions = append([]*domain.TaxRetention{ret.Clone()}, b.retentions...)
	if idemKey != "" {
		b.idemRetentions[idemKey] = ret.Clone()
	}
	return ret.Clone(), nil
}

func (r *Repository) CreateWorkingPaper(ctx context.Context, dbName, idemKey, createdBy string, in domain.CreateWorkingPaperInput) (*domain.WorkingPaper, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	b := r.ensureSeededLocked(dbName)
	if idemKey != "" {
		if cached, ok := b.idemPapers[idemKey]; ok {
			return cached.Clone(), nil
		}
	}

	now := time.Now().UTC().Format("2006-01-02 15:04")
	if _, err := domain.NewWorkingPaper("TMP", in, createdBy, now); err != nil {
		return nil, err
	}
	code := r.seq.Next(dbName, domain.PaperSeqPrefix, seqStartFor(dbName, domain.PaperSeqStart))
	wp, err := domain.NewWorkingPaper(code, in, createdBy, now)
	if err != nil {
		return nil, err
	}
	b.workingPapers = append([]*domain.WorkingPaper{wp.Clone()}, b.workingPapers...)
	if idemKey != "" {
		b.idemPapers[idemKey] = wp.Clone()
	}
	return wp.Clone(), nil
}

func (r *Repository) ClosePeriod(ctx context.Context, dbName, closedBy string, in domain.ClosePeriodInput) (*domain.ClosedPeriod, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	b := r.ensureSeededLocked(dbName)
	now := time.Now().UTC().Format("2006-01-02 15:04")
	periodYM, err := domain.ValidatePeriodYM(in.PeriodYM, "")
	if err != nil || strings.TrimSpace(in.PeriodYM) == "" {
		return nil, apperr.Validation("Debes indicar un periodo válido en formato AAAA-MM para ejecutar el cierre")
	}
	author := strings.TrimSpace(closedBy)
	if author == "" {
		author = "contador"
	}
	notes := strings.TrimSpace(in.Notes)
	if notes == "" {
		notes = "Cierre contable mensual bloqueado para auditoría"
	}
	cp := &domain.ClosedPeriod{
		PeriodYM: periodYM,
		Notes:    notes,
		ClosedBy: author,
		ClosedAt: now,
	}
	b.closedPeriods[periodYM] = cp
	return cp.Clone(), nil
}

func (r *Repository) ReopenPeriod(ctx context.Context, dbName, periodYM string) error {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	b := r.ensureSeededLocked(dbName)
	p := strings.TrimSpace(periodYM)
	if _, ok := b.closedPeriods[p]; !ok {
		return apperr.NotFound("El periodo indicado no se encuentra cerrado")
	}
	delete(b.closedPeriods, p)
	return nil
}
