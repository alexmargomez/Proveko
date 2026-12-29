package s2s

import (
	"context"
	"net/http"
	"sync"

	"ms-comandas/internal/domain"
	"ms-comandas/internal/platform/gateway"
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
	out["products"] = []any{}
	out["warehouses"] = []any{}
	if a == nil || a.gw == nil {
		return out, nil
	}

	targets := []lookupTarget{
		{Service: "ms-inventario", Path: "/all", Keys: []lookupKeyMap{{Out: "products", Src: "products"}, {Out: "warehouses", Src: "warehouses"}}},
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
