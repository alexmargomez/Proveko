package memory

import (
	"context"
	"ms-comandas/internal/domain"
	"ms-comandas/internal/platform/authguard"
	"ms-comandas/internal/platform/apperr"
	"strings"
	"time"
)

func (r *Repository) CreateOrder(ctx context.Context, dbName, idemKey string, in domain.CreateOrderInput) (domain.DiningTable, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		if prev, ok := st.idemOrders[cleanKey]; ok {
			return prev.Clone(), nil
		}
	}

	norm, err := domain.ValidateCreateOrderInput(in)
	if err != nil {
		return domain.DiningTable{}, err
	}

	if norm.Channel == domain.ChannelMesa {
		for i := range st.tables {
			if st.tables[i].ID == norm.TableID {
				candidate := st.tables[i].Clone()
				candidate.NormalizeState()
				ordSeq := ""
				if strings.TrimSpace(candidate.OrderCode) == "" {
					ordSeq = r.seq.Next(dbName, "ORD", orderSeqBase(dbName))
				}
				candidate.ApplyTableOrderMetadata(ordSeq, norm)
				for _, rawIt := range norm.Items {
					resolved := resolveMenuDefaults(st.menuItems, rawIt)
					if _, _, err := candidate.AddOrMergeItem(resolved); err != nil {
						return domain.DiningTable{}, err
					}
				}
				candidate.OrderStage = domain.StageNueva
				candidate.Status = domain.StatusOcupada
				st.tables[i] = candidate
				if cleanKey != "" {
					st.idemOrders[cleanKey] = candidate.Clone()
				}
				return candidate.Clone(), nil
			}
		}
		return domain.DiningTable{}, apperr.NotFound("Mesa no encontrada")
	}

	ordSeq := r.seq.Next(dbName, "ORD", orderSeqBase(dbName))
	ticket := domain.BuildStandaloneOrder(ordSeq, norm)
	for _, rawIt := range norm.Items {
		resolved := resolveMenuDefaults(st.menuItems, rawIt)
		if _, _, err := ticket.AddOrMergeItem(resolved); err != nil {
			return domain.DiningTable{}, err
		}
	}
	ticket.OrderStage = domain.StageNueva
	ticket.Status = domain.StatusOcupada
	st.tables = append(st.tables, ticket.Clone())
	if cleanKey != "" {
		st.idemOrders[cleanKey] = ticket.Clone()
	}
	return ticket.Clone(), nil
}

func (r *Repository) AddItemToTable(ctx context.Context, dbName, idemKey, tableID string, in domain.AddOrderItemInput) (domain.DiningTable, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		if prev, ok := st.idemAddItem[cleanKey]; ok {
			return prev.Clone(), nil
		}
	}

	in = resolveMenuDefaults(st.menuItems, in)

	for i := range st.tables {
		if st.tables[i].ID == tableID {
			candidate := st.tables[i].Clone()
			candidate.NormalizeState()
			if _, _, err := candidate.AddOrMergeItem(in); err != nil {
				return domain.DiningTable{}, err
			}
			if strings.TrimSpace(candidate.OrderCode) == "" {
				candidate.OrderCode = domain.FormatOrderCode(r.seq.Next(dbName, "ORD", orderSeqBase(dbName)))
			}
			st.tables[i] = candidate
			if cleanKey != "" {
				st.idemAddItem[cleanKey] = candidate.Clone()
			}
			return candidate.Clone(), nil
		}
	}
	return domain.DiningTable{}, apperr.NotFound("Mesa no encontrada")
}

func (r *Repository) RemoveItemFromTable(ctx context.Context, dbName, tableID, itemID string) (domain.DiningTable, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	for i := range st.tables {
		if st.tables[i].ID == tableID {
			candidate := st.tables[i].Clone()
			candidate.NormalizeState()
			if err := candidate.RemoveItem(itemID); err != nil {
				return domain.DiningTable{}, err
			}
			st.tables[i] = candidate
			return candidate.Clone(), nil
		}
	}
	return domain.DiningTable{}, apperr.NotFound("Mesa no encontrada")
}

func (r *Repository) SendToKitchen(ctx context.Context, dbName, tableID string) (domain.DiningTable, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	for i := range st.tables {
		if st.tables[i].ID == tableID {
			candidate := st.tables[i].Clone()
			candidate.NormalizeState()
			if err := candidate.SendToKitchen(); err != nil {
				return domain.DiningTable{}, err
			}
			st.tables[i] = candidate
			return candidate.Clone(), nil
		}
	}
	return domain.DiningTable{}, apperr.NotFound("Mesa no encontrada")
}

func (r *Repository) MarkReady(ctx context.Context, dbName, tableID string) (domain.DiningTable, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	for i := range st.tables {
		if st.tables[i].ID == tableID {
			candidate := st.tables[i].Clone()
			candidate.NormalizeState()
			if err := candidate.MarkReady(); err != nil {
				return domain.DiningTable{}, err
			}
			st.tables[i] = candidate
			return candidate.Clone(), nil
		}
	}
	return domain.DiningTable{}, apperr.NotFound("Mesa no encontrada")
}

func (r *Repository) AdvanceStage(ctx context.Context, dbName, tableID, stage string) (domain.DiningTable, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	for i := range st.tables {
		if st.tables[i].ID == tableID {
			candidate := st.tables[i].Clone()
			candidate.NormalizeState()
			if err := candidate.SetStage(stage); err != nil {
				return domain.DiningTable{}, err
			}
			st.tables[i] = candidate
			return candidate.Clone(), nil
		}
	}
	return domain.DiningTable{}, apperr.NotFound("Comanda o mesa no encontrada")
}

func (r *Repository) ClearInvoicedTable(ctx context.Context, dbName, idemKey, tableID, invoiceNumber string) (bool, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		if prev, ok := st.idemCleared[cleanKey]; ok {
			return prev, nil
		}
	}

	for i := range st.tables {
		tbl := &st.tables[i]
		if tbl.ID == tableID || strings.EqualFold(tbl.Name, tableID) || (tbl.OrderCode != "" && strings.EqualFold(tbl.OrderCode, tableID)) {
			if len(tbl.Items) > 0 || tbl.Total > 0 || strings.TrimSpace(tbl.OrderCode) != "" {
				hist := domain.BuildOrderHistoryRecord(*tbl, invoiceNumber, time.Now())
				st.history = append([]domain.OrderHistoryRecord{hist}, st.history...)
			}
			if tbl.IsStandaloneTicket() {
				st.tables = append(st.tables[:i], st.tables[i+1:]...)
			} else {
				tbl.ClearAfterInvoice()
			}
			if cleanKey != "" {
				st.idemCleared[cleanKey] = true
			}
			return true, nil
		}
	}
	return false, apperr.NotFound("Mesa no encontrada")
}
