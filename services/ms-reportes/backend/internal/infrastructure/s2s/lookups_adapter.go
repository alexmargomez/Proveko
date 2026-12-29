package s2s

import (
	"context"
	"net/http"
	"sync"

	"ms-reportes/internal/domain"
	"ms-reportes/internal/platform/gateway"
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
	datasets := map[string]any{}
	out["datasets"] = datasets
	if a == nil || a.gw == nil {
		return out, nil
	}

	targets := []lookupTarget{
		{Service: "ms-facturacion", Path: "/pos-state", Keys: []lookupKeyMap{}},
		{Service: "ms-inventario", Path: "/all", Keys: []lookupKeyMap{}},
		{Service: "ms-clientes", Path: "/all", Keys: []lookupKeyMap{}},
		{Service: "ms-caja", Path: "/summary", Keys: []lookupKeyMap{}},
		{Service: "ms-compras", Path: "/all", Keys: []lookupKeyMap{}},
		{Service: "ms-comandas", Path: "/tables", Keys: []lookupKeyMap{}},
		{Service: "ms-hoteleria", Path: "/rooms", Keys: []lookupKeyMap{}},
		{Service: "ms-taller", Path: "/all", Keys: []lookupKeyMap{}},
		{Service: "ms-bascula", Path: "/all", Keys: []lookupKeyMap{}},
		{Service: "ms-agenda", Path: "/all", Keys: []lookupKeyMap{}},
		{Service: "ms-taquilla", Path: "/all", Keys: []lookupKeyMap{}},
		{Service: "ms-nomina", Path: "/all", Keys: []lookupKeyMap{}},
		{Service: "ms-contabilidad", Path: "/all", Keys: []lookupKeyMap{}},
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
			if raw != nil {
				datasets[t.Service] = raw
			}
		}()
	}
	wg.Wait()
	return out, nil
}
