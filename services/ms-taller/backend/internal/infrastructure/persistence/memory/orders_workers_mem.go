package memory

import (
	"context"
	"ms-taller/internal/domain"
	"ms-taller/internal/platform/authguard"
	"ms-taller/internal/platform/apperr"
	"ms-taller/internal/platform/money"
	"strings"
	"time"
)

func (r *Repository) SettleWorker(ctx context.Context, dbName, idemKey, workerID string) (domain.Settlement, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	cleanKey := strings.TrimSpace(idemKey)
	if cleanKey != "" {
		if prev, ok := st.idemSettles[cleanKey]; ok {
			return prev, nil
		}
	}

	for i := range st.workers {
		if st.workers[i].ID == workerID || strings.EqualFold(st.workers[i].Code, workerID) {
			candidate := st.workers[i]
			liqCode := r.seq.Next(dbName, "LIQ", seqBase(dbName, demoBaseSettlementSeq, baseSettlementSeq))
			settlement, err := candidate.Settle(liqCode, time.Now())
			if err != nil {
				return domain.Settlement{}, err
			}
			st.workers[i] = candidate
			st.settlements = append([]domain.Settlement{settlement}, st.settlements...)
			if cleanKey != "" {
				st.idemSettles[cleanKey] = settlement
			}
			return settlement, nil
		}
	}
	return domain.Settlement{}, apperr.NotFound("Técnico especialista no encontrado")
}

func (r *Repository) RegisterInvoicedOrderAndCommission(ctx context.Context, dbName string, in domain.InvoiceSyncInput) (domain.InvoiceSyncResult, error) {
	dbName = authguard.ResolveDBName(ctx, dbName)
	r.mu.Lock()
	defer r.mu.Unlock()

	st := r.ensureTenantLocked(dbName)
	cleanKey := strings.TrimSpace(in.IdempotencyKey)
	if cleanKey != "" {
		if prev, ok := st.idemInvoiceRPC[cleanKey]; ok {
			return prev, nil
		}
	}

	res := domain.InvoiceSyncResult{Ok: true}
	orderID := strings.TrimSpace(in.WorkOrderID)
	vehID := strings.TrimSpace(in.VehicleID)
	mechID := strings.TrimSpace(in.MechanicID)

	if orderID != "" {
		for i := range st.orders {
			if st.orders[i].ID == orderID {
				st.orders[i].Status = domain.OrderStatusEntregado
				res.Plate = st.orders[i].Plate
				res.VehicleBrand = st.orders[i].VehicleBrand
				res.CurrentKm = st.orders[i].CurrentKm
				res.NextOilKm = st.orders[i].NextOilKm
				if vehID == "" {
					vehID = st.orders[i].VehicleID
				}
				if mechID == "" {
					mechID = st.orders[i].WorkerID
				}
				break
			}
		}
	}

	if res.Plate == "" && vehID != "" {
		for _, v := range st.vehicles {
			if v.ID == vehID || strings.EqualFold(v.Plate, vehID) {
				res.Plate = v.Plate
				res.VehicleBrand = v.Brand
				res.CurrentKm = v.CurrentKm
				res.NextOilKm = v.NextOilKm
				break
			}
		}
	}

	if mechID != "" {
		for i := range st.workers {
			if st.workers[i].ID == mechID || strings.EqualFold(st.workers[i].Code, mechID) {
				res.MechanicName = st.workers[i].Name
				if money.IsFinite(in.LaborGross) && in.LaborGross > 0 {
					st.workers[i].TotalDayGross = money.RoundCents(st.workers[i].TotalDayGross + in.LaborGross)
				}
				break
			}
		}
	}

	if cleanKey != "" {
		st.idemInvoiceRPC[cleanKey] = res
	}
	return res, nil
}
