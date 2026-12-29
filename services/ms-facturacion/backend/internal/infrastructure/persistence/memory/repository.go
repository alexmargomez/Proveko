package memory

import (
	"context"
	"ms-facturacion/internal/domain"
	"ms-facturacion/internal/platform/authguard"
	"ms-facturacion/internal/platform/seqmem"
	"strings"
	"sync"
	"time"
)

const (
	demoTenantDB    = "db_demo_empresa"
	baseInvoiceSeq  = 9012
	baseQuoteSeq    = 3011
	baseDraftInvSeq = 1000
	baseCreditSeq   = 1000
	baseDebitSeq    = 2000
	baseDraftNCSeq  = 100
	baseDraftNDSeq  = 200
)

func seqBasesForDB(dbName string) (invBase, quoteBase, draftInvBase, ncBase, ndBase int) {
	if strings.TrimSpace(dbName) == demoTenantDB || strings.TrimSpace(dbName) == "demo-empresa" || strings.TrimSpace(dbName) == "tenant-demo" {
		return baseInvoiceSeq, baseQuoteSeq, 1001, 1001, baseDebitSeq
	}
	return 0, 0, baseDraftInvSeq, baseCreditSeq, baseDebitSeq
}

type tenantStore struct {
	invoices          []domain.Invoice
	quotes            []domain.Quote
	notes             []domain.AdjustmentNote
	transmissions     map[string]domain.DianTransmission
	transmissionOrder []string
	idemKeys          map[string]string
}

type Repository struct {
	mu      sync.Mutex
	seq     *seqmem.MemoryGenerator
	tenants map[string]*tenantStore
}

var _ domain.Repository = (*Repository)(nil)

func NewRepository() *Repository {
	return &Repository{
		seq:     seqmem.NewMemory(),
		tenants: make(map[string]*tenantStore),
	}
}

func txKey(kind, id string) string {
	return strings.ToUpper(strings.TrimSpace(kind)) + "::" + strings.TrimSpace(id)
}

func (r *Repository) ensureTenantLocked(dbName string) *tenantStore {
	if st, ok := r.tenants[dbName]; ok {
		return st
	}
	invoices := []domain.Invoice{}
	quotes := []domain.Quote{}
	notes := []domain.AdjustmentNote{}
	txMap := make(map[string]domain.DianTransmission)
	txOrder := []string{}

	if strings.TrimSpace(dbName) == demoTenantDB || strings.TrimSpace(dbName) == "demo-empresa" || strings.TrimSpace(dbName) == "tenant-demo" {
		now := time.Now()
		invoices, quotes = domain.DefaultSeedData(now)
		seedNotes, seedTxs := domain.DefaultSeedFiscalData(now, invoices)
		notes = seedNotes
		for _, dt := range seedTxs {
			k := txKey(dt.DocumentKind, dt.DocumentID)
			txMap[k] = dt.Clone()
			txOrder = append(txOrder, k)
		}
	}

	st := &tenantStore{
		invoices:          invoices,
		quotes:            quotes,
		notes:             notes,
		transmissions:     txMap,
		transmissionOrder: txOrder,
		idemKeys:          make(map[string]string),
	}
	r.tenants[dbName] = st
	return st
}

func hydrateInvoiceFromStore(st *tenantStore, inv domain.Invoice) domain.Invoice {
	cp := inv.Clone()
	var dtPtr *domain.DianTransmission
	if dt, ok := st.transmissions[txKey(domain.DocKindInvoice, cp.ID)]; ok {
		dtCopy := dt.Clone()
		dtPtr = &dtCopy
	}
	domain.HydrateInvoiceState(&cp, dtPtr)
	return cp
}

func hydrateNoteFromStore(st *tenantStore, note domain.AdjustmentNote) domain.AdjustmentNote {
	cp := note.Clone()
	docKind := domain.DocumentKindForNoteKind(cp.NoteKind)
	var dtPtr *domain.DianTransmission
	if dt, ok := st.transmissions[txKey(docKind, cp.ID)]; ok {
		dtCopy := dt.Clone()
		dtPtr = &dtCopy
	}
	domain.HydrateAdjustmentNoteState(&cp, dtPtr)
	return cp
}

func (r *Repository) PeekSequences(ctx context.Context, dbName string) (string, string, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	_ = r.ensureTenantLocked(dbName)
	r.mu.Unlock()

	invBase, quoteBase, _, _, _ := seqBasesForDB(dbName)
	nextInv := r.seq.Peek(dbName, "FEVP", invBase)
	nextQuote := r.seq.Peek(dbName, "COT", quoteBase)
	return nextInv, nextQuote, nil
}

func (r *Repository) PeekNoteSequences(ctx context.Context, dbName string) (string, string, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	_ = r.ensureTenantLocked(dbName)
	r.mu.Unlock()

	_, _, _, ncBase, ndBase := seqBasesForDB(dbName)
	nextNC := r.seq.Peek(dbName, "NC", ncBase)
	nextND := r.seq.Peek(dbName, "ND", ndBase)
	return nextNC, nextND, nil
}

func (r *Repository) ReserveInvoiceNumber(ctx context.Context, dbName string) (string, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	_ = r.ensureTenantLocked(dbName)
	r.mu.Unlock()

	invBase, _, _, _, _ := seqBasesForDB(dbName)
	return r.seq.Next(dbName, "FEVP", invBase), nil
}

func (r *Repository) ReserveDraftInvoiceNumber(ctx context.Context, dbName string) (string, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	_ = r.ensureTenantLocked(dbName)
	r.mu.Unlock()

	_, _, draftInvBase, _, _ := seqBasesForDB(dbName)
	return r.seq.Next(dbName, "BOR", draftInvBase), nil
}

func (r *Repository) ReserveQuoteNumber(ctx context.Context, dbName string) (string, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	_ = r.ensureTenantLocked(dbName)
	r.mu.Unlock()

	_, quoteBase, _, _, _ := seqBasesForDB(dbName)
	return r.seq.Next(dbName, "COT", quoteBase), nil
}

func (r *Repository) ReserveCreditNoteNumber(ctx context.Context, dbName string) (string, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	_ = r.ensureTenantLocked(dbName)
	r.mu.Unlock()

	_, _, _, ncBase, _ := seqBasesForDB(dbName)
	return r.seq.Next(dbName, "NC", ncBase), nil
}

func (r *Repository) ReserveDebitNoteNumber(ctx context.Context, dbName string) (string, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	_ = r.ensureTenantLocked(dbName)
	r.mu.Unlock()

	_, _, _, _, ndBase := seqBasesForDB(dbName)
	return r.seq.Next(dbName, "ND", ndBase), nil
}

func (r *Repository) ReserveDraftNoteNumber(ctx context.Context, dbName string, noteKind string) (string, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	_ = r.ensureTenantLocked(dbName)
	r.mu.Unlock()

	if strings.EqualFold(strings.TrimSpace(noteKind), domain.NoteKindDebit) {
		return r.seq.Next(dbName, "BND", baseDraftNDSeq), nil
	}
	return r.seq.Next(dbName, "BNC", baseDraftNCSeq), nil
}

func (r *Repository) FindInvoiceByIdempotencyKey(ctx context.Context, dbName, idemKey string) (*domain.Invoice, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey == "" {
		return nil, nil
	}

	r.mu.Lock()
	defer r.mu.Unlock()
	st := r.ensureTenantLocked(dbName)

	invID, ok := st.idemKeys[cleanKey]
	if !ok {
		return nil, nil
	}
	for _, inv := range st.invoices {
		if inv.ID == invID {
			cp := hydrateInvoiceFromStore(st, inv)
			return &cp, nil
		}
	}
	return nil, nil
}

func (r *Repository) GetInvoiceByID(ctx context.Context, dbName, id string) (*domain.Invoice, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	cleanID := strings.TrimSpace(id)
	if cleanID == "" {
		return nil, nil
	}

	r.mu.Lock()
	defer r.mu.Unlock()
	st := r.ensureTenantLocked(dbName)

	for _, inv := range st.invoices {
		if inv.ID == cleanID {
			cp := hydrateInvoiceFromStore(st, inv)
			return &cp, nil
		}
	}
	return nil, nil
}

func (r *Repository) SaveInvoice(ctx context.Context, dbName string, inv domain.Invoice, idemKey string) error {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()
	st := r.ensureTenantLocked(dbName)

	cp := inv.Clone()
	replaced := false
	for i := range st.invoices {
		if st.invoices[i].ID == cp.ID {
			st.invoices[i] = cp
			replaced = true
			break
		}
	}
	if !replaced {
		st.invoices = append([]domain.Invoice{cp}, st.invoices...)
	}

	if cleanKey := strings.TrimSpace(idemKey); cleanKey != "" {
		st.idemKeys[cleanKey] = cp.ID
	}
	return nil
}

func (r *Repository) ReplaceInvoice(ctx context.Context, dbName, oldID string, inv domain.Invoice) error {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()
	st := r.ensureTenantLocked(dbName)

	cp := inv.Clone()
	cleanOld := strings.TrimSpace(oldID)
	replaced := false

	for i := range st.invoices {
		if (cleanOld != "" && st.invoices[i].ID == cleanOld) || st.invoices[i].ID == cp.ID {
			st.invoices[i] = cp
			replaced = true
			break
		}
	}
	if !replaced {
		st.invoices = append([]domain.Invoice{cp}, st.invoices...)
	}

	if cleanOld != "" && cleanOld != cp.ID {
		oldTxKey := txKey(domain.DocKindInvoice, cleanOld)
		delete(st.transmissions, oldTxKey)
		filteredOrder := make([]string, 0, len(st.transmissionOrder))
		for _, k := range st.transmissionOrder {
			if k != oldTxKey {
				filteredOrder = append(filteredOrder, k)
			}
		}
		st.transmissionOrder = filteredOrder
		for k, v := range st.idemKeys {
			if v == cleanOld {
				st.idemKeys[k] = cp.ID
			}
		}
	}
	return nil
}

func (r *Repository) ListInvoices(ctx context.Context, dbName string) ([]domain.Invoice, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()
	st := r.ensureTenantLocked(dbName)

	out := make([]domain.Invoice, len(st.invoices))
	for i, inv := range st.invoices {
		out[i] = hydrateInvoiceFromStore(st, inv)
	}
	return out, nil
}

func (r *Repository) GetAdjustmentNoteByID(ctx context.Context, dbName, id string) (*domain.AdjustmentNote, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	cleanID := strings.TrimSpace(id)
	if cleanID == "" {
		return nil, nil
	}

	r.mu.Lock()
	defer r.mu.Unlock()
	st := r.ensureTenantLocked(dbName)

	for _, n := range st.notes {
		if n.ID == cleanID {
			cp := hydrateNoteFromStore(st, n)
			return &cp, nil
		}
	}
	return nil, nil
}

func (r *Repository) SaveAdjustmentNote(ctx context.Context, dbName, oldID string, note domain.AdjustmentNote) error {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()
	st := r.ensureTenantLocked(dbName)

	cp := note.Clone()
	cleanOld := strings.TrimSpace(oldID)
	replaced := false
	for i := range st.notes {
		if (cleanOld != "" && st.notes[i].ID == cleanOld) || st.notes[i].ID == cp.ID {
			st.notes[i] = cp
			replaced = true
			break
		}
	}
	if !replaced {
		st.notes = append([]domain.AdjustmentNote{cp}, st.notes...)
	}

	if cleanOld != "" && cleanOld != cp.ID {
		docKind := domain.DocumentKindForNoteKind(cp.NoteKind)
		oldTxKey := txKey(docKind, cleanOld)
		delete(st.transmissions, oldTxKey)
		filteredOrder := make([]string, 0, len(st.transmissionOrder))
		for _, k := range st.transmissionOrder {
			if k != oldTxKey {
				filteredOrder = append(filteredOrder, k)
			}
		}
		st.transmissionOrder = filteredOrder
	}
	return nil
}
