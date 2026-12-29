package bootstrap

import (
	"crypto/ed25519"
	"net/http"

	"ms-taquilla/internal/platform/config"
	"ms-taquilla/internal/platform/gateway"
	"ms-taquilla/internal/platform/dbpool"
	"ms-taquilla/internal/platform/security"
	"ms-taquilla/internal/application"
	"ms-taquilla/internal/domain"
	httpadapter "ms-taquilla/internal/infrastructure/http"
	"ms-taquilla/internal/infrastructure/s2s"
	"ms-taquilla/internal/infrastructure/persistence/memory"
	"ms-taquilla/internal/infrastructure/persistence/postgres"
)

type Service struct {
	handler http.Handler
}

func NewService(
	cfg config.ServiceConfig,
	pubKey ed25519.PublicKey,
	replay *security.ReplayGuard,
	dbMgr *dbpool.Manager,
) (*Service, error) {
	if replay == nil {
		replay = security.NewReplayGuard(16384)
	}

	var repo domain.Repository
	if dbMgr != nil && dbMgr.HasPostgres() {
		repo = postgres.NewRepository(dbMgr)
	} else {
		repo = memory.NewRepository()
	}

	app := application.NewService(repo)
	h := httpadapter.NewHandler(app, pubKey, cfg.S2SSharedKey, replay, cfg.AllowedOrigins)

		gw := gateway.NewClient(cfg.GatewayURL, cfg.S2SSharedKey)
	if gw != nil {
		h.SetLookupsPort(s2s.NewLookupsAdapter(gw))
	}
	return &Service{handler: h.Router()}, nil
}

func (s *Service) Handler() http.Handler {
	return s.handler
}

func (s *Service) Router() http.Handler {
	return s.handler
}

func (s *Service) Close() {}
