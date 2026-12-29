package main

import (
	"context"
	"fmt"
	"log"
	"time"

	"ms-comandas/internal/platform/runtimeassets"
	"ms-comandas/internal/bootstrap"
	"ms-comandas/internal/platform/config"
	"ms-comandas/internal/platform/dbpool"
	"ms-comandas/internal/platform/gateway"
	"ms-comandas/internal/platform/httpx"
	"ms-comandas/internal/platform/security"
)

func main() {
	cfg, err := config.LoadService("ms-comandas", 4105)
	if err != nil {
		log.Fatalf("[ms-comandas] invalid configuration: %v", err)
	}

	gwClient := gateway.NewClient(cfg.GatewayURL, cfg.S2SSharedKey)
	if cfg.CorePublicHex == "" && gwClient != nil {
		for i := 0; i < 6; i++ {
			ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
			pubHex, fetchErr := gwClient.FetchVerifierPublicKey(ctx)
			cancel()
			if fetchErr == nil && pubHex != "" {
				cfg.CorePublicHex = pubHex
				break
			}
			time.Sleep(400 * time.Millisecond)
		}
	}

	pubKey, err := security.LoadVerifierPublicKey(cfg.CorePublicHex, cfg.DevEd25519Seed, cfg.IsProduction())
	if err != nil {
		if gwClient == nil {
			log.Fatalf("[ms-comandas] failed to load verifier public key: %v", err)
		}
		log.Printf("[ms-comandas] awaiting dynamic Ed25519 public key from Gateway (%s)", cfg.GatewayURL)
	}

	replay := security.NewReplayGuard(16384)
	dbMgr := dbpool.NewManager(cfg.CommonConfig, false)
	svc := bootstrap.NewService(cfg, pubKey, replay, dbMgr)

	if gwClient != nil {
		if manifestBytes, mErr := runtimeassets.ManifestBytes(); mErr == nil {
			gwClient.RegisterWithRetry(manifestBytes, cfg.ServicePublicURL)
		} else {
			log.Printf("[%s] manifest warning: %v", cfg.ServiceName, mErr)
		}
	}

	httpAddr := fmt.Sprintf(":%d", cfg.HTTPPort)
	httpSrv := httpx.NewServer(httpAddr, svc.Handler())
	log.Printf("[ms-comandas] HTTP server listening on %s", httpAddr)

	if err := httpx.ListenAndServeGraceful(httpSrv, func() {
		dbMgr.Close()
	}); err != nil {
		log.Fatalf("[ms-comandas] server terminated with error: %v", err)
	}
}
