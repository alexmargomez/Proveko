package domain

import "context"

type LookupsPort interface {
	FetchLookups(ctx context.Context, activeServices []string) (map[string]any, error)
}
