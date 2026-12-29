package s2s

import (
	"context"
	"net/http"
	"sync"

	"ms-facturacion/internal/domain"
	"ms-facturacion/internal/platform/apperr"
	"ms-facturacion/internal/platform/gateway"
)

type lookupKeyMap struct {
	Out string
	Src string
}

type lookupTarget struct {
	Service string
	Path    string
	Keys    []lookupKeyMap
}

type LookupsAdapter struct {
	gw *gateway.Client
}

func NewLookupsAdapter(gw *gateway.Client) domain.LookupsPort {
	if gw == nil {
		return nil
	}
	return &LookupsAdapter{gw: gw}
}

func hasActiveSvc(list []string, target string) bool {
	for _, s := range list {
		if s == target {
			return true
		}
	}
	return false
}

func (a *LookupsAdapter) FetchLookups(ctx context.Context, activeServices []string) (map[string]any, error) {
	out := map[string]any{"ok": true}
	out["customers"] = []any{}
	out["tariffs"] = []any{}
	out["products"] = []any{}
	out["warehouses"] = []any{}
	out["vehicles"] = []any{}
	out["workOrders"] = []any{}
	out["workers"] = []any{}
	out["diningTables"] = []any{}
	if a == nil || a.gw == nil {
		return out, nil
	}

	targets := []lookupTarget{
		{Service: "ms-clientes", Path: "/all", Keys: []lookupKeyMap{{Out: "customers", Src: "customers"}, {Out: "tariffs", Src: "tariffs"}}},
		{Service: "ms-inventario", Path: "/all", Keys: []lookupKeyMap{{Out: "products", Src: "products"}, {Out: "warehouses", Src: "warehouses"}}},
		{Service: "ms-taller", Path: "/all", Keys: []lookupKeyMap{{Out: "vehicles", Src: "vehicles"}, {Out: "workOrders", Src: "orders"}, {Out: "workers", Src: "workers"}}},
		{Service: "ms-comandas", Path: "/tables", Keys: []lookupKeyMap{{Out: "diningTables", Src: "tables"}}},
	}

	var (
		wg sync.WaitGroup
		mu sync.Mutex
	)
	for _, tgt := range targets {
		if !hasActiveSvc(activeServices, tgt.Service) {
			continue
		}
		t := tgt
		wg.Add(1)
		go func() {
			defer wg.Done()
			var raw map[string]any
			if err := a.gw.CallS2S(ctx, t.Service, http.MethodGet, t.Path, "", nil, &raw); err != nil {
				return
			}
			mu.Lock()
			defer mu.Unlock()
			for _, km := range t.Keys {
				if km.Src == "" {
					out[km.Out] = raw
				} else if v, ok := raw[km.Src]; ok && v != nil {
					out[km.Out] = v
				}
			}
		}()
	}
	wg.Wait()
	return out, nil
}

func (a *LookupsAdapter) QuickCreateCustomer(ctx context.Context, payload map[string]any) (map[string]any, error) {
	if a == nil || a.gw == nil {
		return nil, apperr.Upstream("Bus S2S no disponible para crear clientes")
	}
	var resp map[string]any
	if err := a.gw.CallS2S(ctx, "ms-clientes", http.MethodPost, "/customers", "", payload, &resp); err != nil {
		return nil, err
	}
	return resp, nil
}

func (a *LookupsAdapter) QuickCreateVehicle(ctx context.Context, payload map[string]any) (map[string]any, error) {
	if a == nil || a.gw == nil {
		return nil, apperr.Upstream("Bus S2S no disponible para crear vehículos")
	}
	var resp map[string]any
	if err := a.gw.CallS2S(ctx, "ms-taller", http.MethodPost, "/vehicles", "", payload, &resp); err != nil {
		return nil, err
	}
	return resp, nil
}
