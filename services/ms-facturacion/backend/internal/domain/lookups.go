package domain

import "context"

type LookupsPort interface {
	FetchLookups(ctx context.Context, activeServices []string) (map[string]any, error)
	QuickCreateCustomer(ctx context.Context, payload map[string]any) (map[string]any, error)
	QuickCreateVehicle(ctx context.Context, payload map[string]any) (map[string]any, error)
}
