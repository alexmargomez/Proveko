package main

import (
	"fmt"
	"log"
	"time"

	"ms-core/internal/platform/staticfs"
	"ms-core/internal/bootstrap/gateway"
	"ms-core/internal/bootstrap/provisioning"
	"ms-core/internal/platform/config"
	"ms-core/internal/platform/dbpool"
	"ms-core/internal/platform/httpx"
	"ms-core/internal/platform/security"
)

func main() {
	cfg, err := config.LoadCore()
	if err != nil {
		log.Fatalf("[ms-core] invalid configuration: %v", err)
	}
	privKey, _, err := security.LoadCoreKeyPair(cfg.CorePrivateHex, cfg.DevEd25519Seed, cfg.IsProduction())
	if err != nil {
		log.Fatalf("[ms-core] failed to load Ed25519 key pair: %v", err)
	}

	dbMgr := dbpool.NewManager(cfg.CommonConfig, true)
	var reg *provisioning.Registry
	for attempt := 1; attempt <= 8; attempt++ {
		reg, err = provisioning.NewRegistry(cfg, dbMgr)
		if err == nil {
			break
		}
		if attempt < 8 {
			log.Printf("[ms-core] waiting for database initialization (attempt %d/8): %v", attempt, err)
			time.Sleep(time.Duration(attempt) * time.Second)
		}
	}
	if err != nil {
		dbMgr.Close()
		log.Fatalf("[ms-core] failed to initialize registry: %v", err)
	}

	gw := gateway.New(cfg, privKey, reg, staticfs.Resolve())
	addr := fmt.Sprintf(":%d", cfg.HTTPPort)
	httpSrv := httpx.NewServer(addr, gw.Router())
	log.Printf("[ms-core] Central Hub-and-Spoke Gateway listening on %s", addr)

	if err := httpx.ListenAndServeGraceful(httpSrv, func() {
		dbMgr.Close()
	}); err != nil {
		log.Fatalf("[ms-core] server terminated with error: %v", err)
	}
}
