package memory

import (
	"context"
	"sort"
	"strings"
	"sync"
	"time"

	"ms-contabilidad/internal/domain"
	"ms-contabilidad/internal/platform/apperr"
	"ms-contabilidad/internal/platform/money"
	"ms-contabilidad/internal/platform/seqmem"
)

const demoTenantDB = "db_demo_empresa"

func isDemoTenant(dbName string) bool {
	return strings.TrimSpace(dbName) == demoTenantDB
}

func seqStartFor(dbName string, demoBase int) int {
	if isDemoTenant(dbName) {
		return demoBase
	}
	return 0
}

type tenantBucket struct {
	accounts       []*domain.PucAccount
	vouchers       []*domain.AccountingVoucher
	retentions     []*domain.TaxRetention
	workingPapers  []*domain.WorkingPaper
	closedPeriods  map[string]*domain.ClosedPeriod
	idemAccounts   map[string]*domain.PucAccount
	idemVouchers   map[string]*domain.AccountingVoucher
	idemRetentions map[string]*domain.TaxRetention
	idemPapers     map[string]*domain.WorkingPaper
}

type Repository struct {
	mu      sync.Mutex
	seq     *seqmem.MemoryGenerator
	buckets map[string]*tenantBucket
}

func NewRepository() *Repository {
	return &Repository{
		seq:     seqmem.NewMemory(),
		buckets: make(map[string]*tenantBucket),
	}
}

func (r *Repository) ensureSeededLocked(dbName string) *tenantBucket {
	if b, ok := r.buckets[dbName]; ok {
		return b
	}
	now := time.Now().UTC().Format("2006-01-02 15:04")
	periodYM := now[:7]
	accounts := domain.DefaultPucCatalog(now)

	b := &tenantBucket{
		accounts:       accounts,
		vouchers:       []*domain.AccountingVoucher{},
		retentions:     []*domain.TaxRetention{},
		workingPapers:  []*domain.WorkingPaper{},
		closedPeriods:  make(map[string]*domain.ClosedPeriod),
		idemAccounts:   make(map[string]*domain.PucAccount),
		idemVouchers:   make(map[string]*domain.AccountingVoucher),
		idemRetentions: make(map[string]*domain.TaxRetention),
		idemPapers:     make(map[string]*domain.WorkingPaper),
	}

	if !isDemoTenant(dbName) {
		r.buckets[dbName] = b
		return b
	}

	resolveAcc := func(ref string) *domain.PucAccount {
		for _, a := range accounts {
			if a.ID == ref || a.Code == ref {
				return a
			}
		}
		return nil
	}

	cmp1Code := r.seq.Next(dbName, domain.VoucherSeqPrefix, seqStartFor(dbName, domain.VoucherSeqStart))
	v1, _ := domain.BuildAccountingVoucher(cmp1Code, resolveAcc, domain.CreateVoucherInput{
		VoucherType:    "CI",
		CostCenter:     "Comercial",
		PeriodYM:       periodYM,
		ThirdPartyID:   "cli-demo-1",
		ThirdPartyName: "Inversiones del Norte S.A.S.",
		ThirdPartyNit:  "900312880",
		Concept:        "Factura de venta con IVA 19% y anticipo Retefuente 2.5%",
		Lines: []domain.VoucherLineInput{
			{AccountID: "111005", Debit: 2155250, Credit: 0, Description: "Recaudo bancario neto factura corporativa"},
			{AccountID: "135515", Debit: 46250, Credit: 0, Description: "Anticipo Retefuente 2.5% practicada por cliente"},
			{AccountID: "413505", Debit: 0, Credit: 1850000, Description: "Ingreso operacional venta mercancías"},
			{AccountID: "240805", Debit: 0, Credit: 351500, Description: "IVA generado tarifa general 19%"},
		},
	}, "contador@empresa.co", now)

	cmp2Code := r.seq.Next(dbName, domain.VoucherSeqPrefix, seqStartFor(dbName, domain.VoucherSeqStart))
	v2, _ := domain.BuildAccountingVoucher(cmp2Code, resolveAcc, domain.CreateVoucherInput{
		VoucherType:    "CC",
		CostCenter:     "Administración",
		PeriodYM:       periodYM,
		ThirdPartyName: "Consultores Tributarios Asociados S.A.S.",
		ThirdPartyNit:  "800197268",
		Concept:        "Causación honorarios revisoría fiscal con IVA y retenciones",
		Lines: []domain.VoucherLineInput{
			{AccountID: "511025", Debit: 1200000, Credit: 0, Description: "Honorarios asesoría contable y tributaria"},
			{AccountID: "240810", Debit: 228000, Credit: 0, Description: "IVA descontable servicios profesionales 19%"},
			{AccountID: "236515", Debit: 0, Credit: 132000, Description: "Retención en la fuente honorarios 11%"},
			{AccountID: "236805", Debit: 0, Credit: 11592, Description: "ReteICA servicios profesionales 9.66x1000"},
			{AccountID: "233525", Debit: 0, Credit: 1284408, Description: "Cuenta por pagar neta firma consultora"},
		},
	}, "contador@empresa.co", now)

	if v2 != nil {
		b.vouchers = append(b.vouchers, v2)
	}
	if v1 != nil {
		b.vouchers = append(b.vouchers, v1)
	}

	retCode := r.seq.Next(dbName, domain.RetentionSeqPrefix, seqStartFor(dbName, domain.RetentionSeqStart))
	ret1, _ := domain.NewTaxRetention(retCode, domain.CreateRetentionInput{
		TaxKind:        "RETEFUENTE",
		ConceptCode:    "5002",
		ConceptName:    "Honorarios y Consultoría Persona Jurídica (11%)",
		ThirdPartyName: "Consultores Tributarios Asociados S.A.S.",
		ThirdPartyNit:  "800197268",
		DaneCode:       "11001",
		PeriodYM:       periodYM,
		BaseAmount:     1200000,
		RatePct:        11,
	}, "contador@empresa.co", now)
	if ret1 != nil {
		if v2 != nil {
			ret1.VoucherCode = v2.Code
		}
		b.retentions = append(b.retentions, ret1)
	}

	pptCode := r.seq.Next(dbName, domain.PaperSeqPrefix, seqStartFor(dbName, domain.PaperSeqStart))
	wp1, _ := domain.NewWorkingPaper(pptCode, domain.CreateWorkingPaperInput{
		PaperType:    "RST",
		Title:        "Estudio Comparativo Anual Ordinario vs Régimen Simple (Ley 2277)",
		PeriodYM:     periodYM,
		SummaryValue: 18450000,
		Verdict:      "RÉGIMEN SIMPLE (RST) — Ahorro proyectado positivo",
		Payload: map[string]any{
			"activityGroup":        "GRUPO_2",
			"annualGrossIncome":    420000000,
			"annualCostsExpenses":  260000000,
			"recommendedRegime":    "RÉGIMEN SIMPLE (RST)",
			"annualSavingsWithRst": 18450000,
		},
	}, "contador@empresa.co", now)
	if wp1 != nil {
		b.workingPapers = append(b.workingPapers, wp1)
	}

	r.buckets[dbName] = b
	return b
}

func (r *Repository) GetAll(_ context.Context, dbName string) (*domain.AllState, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	b := r.ensureSeededLocked(dbName)
	accounts := make([]*domain.PucAccount, len(b.accounts))
	for i, acc := range b.accounts {
		accounts[i] = acc.Clone()
	}
	sort.Slice(accounts, func(i, j int) bool {
		return accounts[i].Code < accounts[j].Code
	})

	vouchers := make([]*domain.AccountingVoucher, len(b.vouchers))
	for i, v := range b.vouchers {
		vouchers[i] = v.Clone()
	}

	retentions := make([]*domain.TaxRetention, len(b.retentions))
	for i, ret := range b.retentions {
		retentions[i] = ret.Clone()
	}

	papers := make([]*domain.WorkingPaper, len(b.workingPapers))
	for i, wp := range b.workingPapers {
		papers[i] = wp.Clone()
	}

	closed := make([]*domain.ClosedPeriod, 0, len(b.closedPeriods))
	for _, cp := range b.closedPeriods {
		closed = append(closed, cp.Clone())
	}
	sort.Slice(closed, func(i, j int) bool {
		return closed[i].PeriodYM > closed[j].PeriodYM
	})

	nextVoucher := r.seq.Peek(dbName, domain.VoucherSeqPrefix, seqStartFor(dbName, domain.VoucherSeqStart))
	nextRetention := r.seq.Peek(dbName, domain.RetentionSeqPrefix, seqStartFor(dbName, domain.RetentionSeqStart))
	nextPaper := r.seq.Peek(dbName, domain.PaperSeqPrefix, seqStartFor(dbName, domain.PaperSeqStart))
	balances := domain.ComputeAccountBalances(accounts, vouchers)
	finSummary := domain.ComputeFinancialStatements(balances)
	exogena := domain.BuildExogenaDraft(vouchers, retentions)

	return &domain.AllState{
		NextCode:            nextVoucher,
		NextVoucherCode:     nextVoucher,
		NextRetentionCode:   nextRetention,
		NextPaperCode:       nextPaper,
		DefaultUvt:          domain.DefaultUvtCOP,
		DefaultSmmlv:        domain.DefaultSmmlvCOP,
		PucAccounts:         accounts,
		Vouchers:            vouchers,
		Balances:            balances,
		FinancialStatements: finSummary,
		Retentions:          retentions,
		WorkingPapers:       papers,
		ClosedPeriods:       closed,
		ExogenaDraft:        exogena,
		DaneMunicipalities:  domain.OfficialDaneMunicipalities(),
	}, nil
}

func (r *Repository) CreatePucAccount(_ context.Context, dbName, idemKey string, in domain.CreatePucAccountInput) (*domain.PucAccount, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	b := r.ensureSeededLocked(dbName)
	if idemKey != "" {
		if cached, ok := b.idemAccounts[idemKey]; ok {
			return cached.Clone(), nil
		}
	}

	now := time.Now().UTC().Format("2006-01-02 15:04")
	acc, err := domain.NewPucAccount(money.NewID("puc"), in, now)
	if err != nil {
		return nil, err
	}

	for _, existing := range b.accounts {
		if existing.Code == acc.Code {
			return nil, apperr.Conflict("La subcuenta PUC " + acc.Code + " ya se encuentra registrada en el catálogo")
		}
	}

	b.accounts = append(b.accounts, acc.Clone())
	if idemKey != "" {
		b.idemAccounts[idemKey] = acc.Clone()
	}
	return acc.Clone(), nil
}

func (r *Repository) CreateVoucher(_ context.Context, dbName, idemKey, createdBy string, in domain.CreateVoucherInput) (*domain.AccountingVoucher, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	b := r.ensureSeededLocked(dbName)
	if idemKey != "" {
		if cached, ok := b.idemVouchers[idemKey]; ok {
			return cached.Clone(), nil
		}
	}

	now := time.Now().UTC().Format("2006-01-02 15:04")
	periodYM, err := domain.ValidatePeriodYM(in.PeriodYM, now)
	if err != nil {
		return nil, err
	}
	if _, isClosed := b.closedPeriods[periodYM]; isClosed {
		return nil, apperr.Conflict("El periodo contable " + periodYM + " se encuentra cerrado y bloqueado para nuevos asientos")
	}

	resolveAcc := func(ref string) *domain.PucAccount {
		for _, acc := range b.accounts {
			if acc.ID == ref || acc.Code == ref {
				return acc
			}
		}
		return nil
	}

	if _, err := domain.BuildAccountingVoucher("TMP", resolveAcc, in, createdBy, now); err != nil {
		return nil, err
	}

	code := r.seq.Next(dbName, domain.VoucherSeqPrefix, seqStartFor(dbName, domain.VoucherSeqStart))
	voucher, err := domain.BuildAccountingVoucher(code, resolveAcc, in, createdBy, now)
	if err != nil {
		return nil, err
	}

	b.vouchers = append([]*domain.AccountingVoucher{voucher.Clone()}, b.vouchers...)
	if idemKey != "" {
		b.idemVouchers[idemKey] = voucher.Clone()
	}
	return voucher.Clone(), nil
}

func (r *Repository) CreateRetention(_ context.Context, dbName, idemKey, createdBy string, in domain.CreateRetentionInput) (*domain.TaxRetention, error) {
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

func (r *Repository) CreateWorkingPaper(_ context.Context, dbName, idemKey, createdBy string, in domain.CreateWorkingPaperInput) (*domain.WorkingPaper, error) {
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

func (r *Repository) ClosePeriod(_ context.Context, dbName, closedBy string, in domain.ClosePeriodInput) (*domain.ClosedPeriod, error) {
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

func (r *Repository) ReopenPeriod(_ context.Context, dbName, periodYM string) error {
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
