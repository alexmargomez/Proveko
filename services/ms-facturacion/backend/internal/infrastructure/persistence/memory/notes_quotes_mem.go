package memory

import (
	"context"
	"ms-facturacion/internal/domain"
	"ms-facturacion/internal/platform/authguard"
	"strings"
)

func (r *Repository) ListAdjustmentNotes(ctx context.Context, dbName string) ([]domain.AdjustmentNote, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()
	st := r.ensureTenantLocked(dbName)

	out := make([]domain.AdjustmentNote, len(st.notes))
	for i, n := range st.notes {
		out[i] = hydrateNoteFromStore(st, n)
	}
	return out, nil
}

func (r *Repository) GetDianTransmission(ctx context.Context, dbName, documentKind, documentID string) (*domain.DianTransmission, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()
	st := r.ensureTenantLocked(dbName)

	if dt, ok := st.transmissions[txKey(documentKind, documentID)]; ok {
		cp := dt.Clone()
		return &cp, nil
	}
	return nil, nil
}

func (r *Repository) UpsertDianTransmission(ctx context.Context, dbName string, dt domain.DianTransmission) error {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()
	st := r.ensureTenantLocked(dbName)

	cp := dt.Clone()
	cp.DocumentKind = strings.ToUpper(strings.TrimSpace(cp.DocumentKind))
	cp.DocumentID = strings.TrimSpace(cp.DocumentID)
	if cp.Environment == "" {
		cp.Environment = "PRODUCCION"
	}
	k := txKey(cp.DocumentKind, cp.DocumentID)
	if _, exists := st.transmissions[k]; !exists {
		st.transmissionOrder = append([]string{k}, st.transmissionOrder...)
	}
	st.transmissions[k] = cp
	return nil
}

func (r *Repository) ListDianTransmissions(ctx context.Context, dbName string) ([]domain.DianTransmission, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()
	st := r.ensureTenantLocked(dbName)

	out := make([]domain.DianTransmission, 0, len(st.transmissions))
	for _, k := range st.transmissionOrder {
		if dt, ok := st.transmissions[k]; ok {
			out = append(out, dt.Clone())
		}
	}
	return out, nil
}

func (r *Repository) CreateQuote(ctx context.Context, dbName string, quote domain.Quote) error {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()
	st := r.ensureTenantLocked(dbName)

	cp := quote.Clone()
	st.quotes = append([]domain.Quote{cp}, st.quotes...)
	return nil
}

func (r *Repository) ListQuotes(ctx context.Context, dbName string) ([]domain.Quote, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()
	st := r.ensureTenantLocked(dbName)

	out := make([]domain.Quote, len(st.quotes))
	for i, q := range st.quotes {
		out[i] = q.Clone()
	}
	return out, nil
}

func (r *Repository) GetSummary(ctx context.Context, dbName string) (domain.SalesSummary, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	invoices, err := r.ListInvoices(context.Background(), dbName)
	if err != nil {
		return domain.SalesSummary{}, err
	}
	r.mu.Lock()
	st := r.ensureTenantLocked(dbName)
	quoteCount := len(st.quotes)
	r.mu.Unlock()

	return domain.ComputeSummary(invoices, quoteCount), nil
}
