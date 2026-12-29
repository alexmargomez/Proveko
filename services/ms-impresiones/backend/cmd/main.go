package main

import (
	"context"
	"fmt"
	"log"
	"time"

	"ms-impresiones/internal/platform/runtimeassets"
	"ms-impresiones/internal/bootstrap"
	"ms-impresiones/internal/platform/config"
	"ms-impresiones/internal/platform/dbpool"
	"ms-impresiones/internal/platform/gateway"
	"ms-impresiones/internal/platform/httpx"
	"ms-impresiones/internal/platform/security"
)

func main() {
	cfg, err := config.LoadService("ms-impresiones", 4115)
	if err != nil {
		log.Fatalf("[ms-impresiones] invalid configuration: %v", err)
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
			log.Fatalf("[ms-impresiones] failed to load verifier public key: %v", err)
		}
		log.Printf("[ms-impresiones] awaiting dynamic Ed25519 public key from Gateway (%s)", cfg.GatewayURL)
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
	log.Printf("[ms-impresiones] HTTP server listening on %s", httpAddr)

	if err := httpx.ListenAndServeGraceful(httpSrv, func() {
		dbMgr.Close()
	}); err != nil {
		log.Fatalf("[ms-impresiones] server terminated with error: %v", err)
	}
}
