package httpadapter

import (
	"crypto/ed25519"
	"crypto/sha256"
	"encoding/hex"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"io/fs"
	"ms-core/internal/application"
	"ms-core/internal/infrastructure/catalog"
	"ms-core/internal/platform/apperr"
	"ms-core/internal/platform/config"
	"ms-core/internal/platform/httpx"
	"ms-core/internal/platform/licensegate"
	"ms-core/internal/platform/security"
	"net"
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
	"path"
	"strings"
	"sync"
	"time"
)

const (
	sessionCookieName = "pk_session"
	sessionTTL        = 12 * time.Hour
	passportTTL       = 25 * time.Second
)

var reservedAPIPrefixes = []string{
	"/api/v1/core",
	"/api/v1/auth",
	"/api/v1/gateway",
	"/api/v1/s2s",
	"/api/v1/system",
	"/api/v1/platform",
	"/api/v1/admin",
	"/api/v1/bootstrap",
	"/api/v1/tenants",
	"/api/v1/health",
}

var s2sAllowedTargets = map[string][]string{
	"ms-facturacion": {
		"ms-inventario",
		"ms-clientes",
		"ms-taller",
		"ms-hoteleria",
		"ms-comandas",
		"ms-impresiones",
		"ms-platform",
	},
	"ms-reportes": {
		"ms-facturacion",
		"ms-inventario",
		"ms-clientes",
		"ms-caja",
		"ms-compras",
		"ms-comandas",
		"ms-hoteleria",
		"ms-taller",
		"ms-bascula",
		"ms-agenda",
		"ms-taquilla",
		"ms-nomina",
		"ms-contabilidad",
	},
	"ms-caja": {
		"ms-facturacion",
	},
	"ms-contabilidad": {
		"ms-clientes",
		"ms-nomina",
		"ms-facturacion",
		"ms-compras",
	},
	"ms-comandas": {
		"ms-inventario",
	},
	"ms-compras": {
		"ms-inventario",
		"ms-impresiones",
		"ms-platform",
	},
	"ms-inventario": {
		"ms-compras",
	},
	"ms-agenda": {
		"ms-clientes",
	},
	"ms-hoteleria": {
		"ms-clientes",
	},
	"ms-taller": {
		"ms-clientes",
	},
	"ms-taquilla": {
		"ms-clientes",
	},
}

type upstreamEntry struct {
	serviceKey string
	apiPrefix  string
	targetURL  string
	proxy      *httputil.ReverseProxy
}

type GatewayServer struct {
	cfg         config.CoreConfig
	privKey     ed25519.PrivateKey
	pubKey      ed25519.PublicKey
	svc         *application.CoreService
	cat         *catalog.Provider
	staticFS    fs.FS
	transport   *http.Transport
	s2sReplay   *security.ReplayGuard
	mu          sync.RWMutex
	upstreams   map[string]upstreamEntry
	byServiceID map[string]upstreamEntry
}

func NewGatewayServer(
	cfg config.CoreConfig,
	privKey ed25519.PrivateKey,
	svc *application.CoreService,
	cat *catalog.Provider,
	staticFS fs.FS,
) *GatewayServer {
	transport := &http.Transport{
		Proxy: http.ProxyFromEnvironment,
		DialContext: (&net.Dialer{
			Timeout:   3 * time.Second,
			KeepAlive: 30 * time.Second,
		}).DialContext,
		MaxIdleConns:          256,
		MaxIdleConnsPerHost:   32,
		IdleConnTimeout:       90 * time.Second,
		TLSHandshakeTimeout:   5 * time.Second,
		ResponseHeaderTimeout: 15 * time.Second,
		ExpectContinueTimeout: 1 * time.Second,
	}

	var pubKey ed25519.PublicKey
	if len(privKey) == ed25519.PrivateKeySize {
		pubKey = privKey.Public().(ed25519.PublicKey)
	}

	g := &GatewayServer{
		cfg:         cfg,
		privKey:     privKey,
		pubKey:      pubKey,
		svc:         svc,
		cat:         cat,
		staticFS:    staticFS,
		transport:   transport,
		s2sReplay:   security.NewReplayGuard(32768),
		upstreams:   make(map[string]upstreamEntry),
		byServiceID: make(map[string]upstreamEntry),
	}
	if cfg.PlatformUpstreamURL != "" {
		g.RegisterUpstream("ms-platform", "/api/v1/platform", cfg.PlatformUpstreamURL)
	}
	if cfg.AdminUpstreamURL != "" {
		g.RegisterUpstream("ms-admin", "/api/v1/admin", cfg.AdminUpstreamURL)
	}
	for _, m := range cat.Catalog() {
		envName := catalog.ServiceEnvVar(m.ServiceKey)
		if rawURL := strings.TrimSpace(os.Getenv(envName)); rawURL != "" {
			g.RegisterUpstream(m.ServiceKey, m.APIPrefix, rawURL)
		}
	}
	return g
}

func (g *GatewayServer) RegisterUpstream(serviceKey, apiPrefix, upstreamURL string) {
	trimmedPrefix := "/" + strings.Trim(strings.TrimSpace(apiPrefix), "/")
	parsed, err := url.Parse(strings.TrimRight(strings.TrimSpace(upstreamURL), "/"))
	if err != nil || parsed.Scheme == "" || parsed.Host == "" {
		return
	}
	proxy := httputil.NewSingleHostReverseProxy(parsed)
	proxy.Transport = g.transport
	origDirector := proxy.Director
	proxy.Director = func(req *http.Request) {
		origDirector(req)
		req.Host = parsed.Host
		req.Header.Del("Cookie")
		req.Header.Del("Authorization")
	}
	proxy.ErrorHandler = func(w http.ResponseWriter, _ *http.Request, _ error) {
		httpx.Error(w, http.StatusBadGateway, "El servicio independiente "+serviceKey+" no se encuentra disponible temporalmente")
	}

	entry := upstreamEntry{
		serviceKey: serviceKey,
		apiPrefix:  trimmedPrefix,
		targetURL:  parsed.String(),
		proxy:      proxy,
	}
	g.mu.Lock()
	g.upstreams[trimmedPrefix] = entry
	g.byServiceID[serviceKey] = entry
	g.mu.Unlock()
}

func validateDynamicRegistration(manifest licensegate.ServiceManifest, rawServiceURL string) error {
	svcKey := strings.TrimSpace(manifest.ServiceKey)
	if svcKey == "ms-core" {
		return apperr.Forbidden("No está permitido sobreescribir el plano de control ms-core")
	}
	prefix := path.Clean("/" + strings.Trim(strings.TrimSpace(manifest.APIPrefix), "/"))
	if svcKey == "ms-platform" {
		if prefix != "/api/v1/platform" {
			return apperr.Validation("El servicio ms-platform debe utilizar /api/v1/platform")
		}
	} else if svcKey == "ms-admin" {
		if prefix != "/api/v1/admin" {
			return apperr.Validation("El servicio ms-admin debe utilizar /api/v1/admin")
		}
	} else {
		if !strings.HasPrefix(prefix, "/api/v1/") || prefix == "/api/v1" {
			return apperr.Validation("El apiPrefix del microservicio debe pertenecer a /api/v1/<servicio>")
		}
		for _, reserved := range reservedAPIPrefixes {
			if prefix == reserved || strings.HasPrefix(prefix, reserved+"/") {
				return apperr.Forbidden("El apiPrefix solicitado colisiona con una ruta reservada del Gateway")
			}
		}
	}

	parsed, err := url.Parse(strings.TrimRight(strings.TrimSpace(rawServiceURL), "/"))
	if err != nil || parsed.Host == "" || parsed.User != nil {
		return apperr.Validation("La dirección serviceUrl del microservicio es inválida")
	}
	scheme := strings.ToLower(parsed.Scheme)
	if scheme != "http" && scheme != "https" {
		return apperr.Validation("El esquema de serviceUrl debe ser http o https")
	}
	hostOnly := parsed.Hostname()
	if ip := net.ParseIP(hostOnly); ip != nil {
		if ip.IsUnspecified() || ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() || ip.IsMulticast() {
			return apperr.Forbidden("Dirección IP de destino rechazada por política anti-SSRF")
		}
	}
	return nil
}

func isAllowedS2SCall(callerAudience, targetService string) bool {
	if targetService == "ms-platform" || targetService == "ms-impresiones" {
		return strings.HasPrefix(callerAudience, "ms-") && callerAudience != "ms-core"
	}
	allowed, ok := s2sAllowedTargets[callerAudience]
	if !ok {
		return false
	}
	return containsExact(allowed, targetService)
}

func (g *GatewayServer) Router() http.Handler {
	r := chi.NewRouter()
	r.Use(middleware.Recoverer)
	r.Use(httpx.CORS(g.cfg.AllowedOrigins))

	r.Get("/api/v1/health", func(w http.ResponseWriter, _ *http.Request) {
		httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "service": "ms-core"})
	})

	r.Route("/api/v1/core", func(cr chi.Router) {
		cr.Get("/public-catalog", g.handlePublicCatalog)
		cr.Post("/demo-session", g.handleDemoSession)
		cr.Post("/login", g.handleLogin)
		cr.Post("/verify-totp", g.handleVerifyTOTP)
		cr.Post("/register", g.handleRegister)
		cr.Post("/logout", g.handleLogout)
		cr.Get("/bootstrap", g.handleBootstrap)
		cr.Post("/impersonate", g.handleImpersonate)
		cr.Post("/stop-impersonation", g.handleStopImpersonation)
		cr.Post("/tenants", g.handleAdminCreateTenant)
		cr.Put("/tenants/{tenantId}/subscriptions", g.handleUpdateSubscriptions)
		cr.Put("/tenants/{tenantId}/status", g.handleUpdateTenantStatus)
		cr.Put("/tenants/{tenantId}/quotas", g.handleUpdateTenantQuotas)
		cr.Get("/tenants/{tenantId}/users", g.handleAdminListTenantUsers)
		cr.Post("/tenants/{tenantId}/users", g.handleAdminCreateTenantUser)
		cr.Get("/activation-requests", g.handleListActivationRequests)

		cr.Route("/company", func(cc chi.Router) {
			cc.Get("/users", g.handleListCompanyUsers)
			cc.Post("/users", g.handleCreateCompanyUser)
			cc.Put("/users/{userId}", g.handleUpdateCompanyUser)
			cc.Delete("/users/{userId}", g.handleDeleteCompanyUser)
			cc.Post("/activate-modules", g.handleSelfActivateModules)
			cc.Get("/activation-requests", g.handleListActivationRequests)
		})
	})
	g.mountInternalAdminRoutes(r)

	r.Route("/api/v1/auth", func(ar chi.Router) {
		ar.Post("/login", g.handleLogin)
		ar.Post("/verify-totp", g.handleVerifyTOTP)
		ar.Post("/register-tenant", g.handleRegister)
		ar.Post("/logout", g.handleLogout)
		ar.Post("/impersonate/{tenantId}", g.handleImpersonateByURL)
		ar.Post("/stop-impersonation", g.handleStopImpersonation)
	})
	r.Get("/api/v1/bootstrap", g.handleBootstrap)
	r.Post("/api/v1/tenants", g.handleAdminCreateTenant)
	r.Put("/api/v1/tenants/{tenantId}/subscriptions", g.handleUpdateSubscriptions)
	r.Put("/api/v1/tenants/{tenantId}/status", g.handleUpdateTenantStatus)

	r.Get("/api/v1/gateway/public-key", g.handleGatewayPublicKey)
	r.Post("/api/v1/gateway/register", g.handleGatewayRegister)
	r.Get("/api/v1/system/license/{tenantId}", g.handleSystemLicense)

	r.HandleFunc("/api/v1/platform", g.handlePlatformProxy)
	r.HandleFunc("/api/v1/platform/*", g.handlePlatformProxy)
	r.HandleFunc("/api/v1/admin", g.handleAdminProxy)
	r.HandleFunc("/api/v1/admin/*", g.handleAdminProxy)
	r.HandleFunc("/api/v1/s2s/{targetService}/*", g.handleS2SBus)
	r.HandleFunc("/api/v1/*", g.handleServiceProxy)

	if g.staticFS != nil {
		fileServer := http.FileServer(http.FS(g.staticFS))
		computePathETag := func(p string) string {
			if raw, readErr := fs.ReadFile(g.staticFS, p); readErr == nil && len(raw) > 0 {
				sum := sha256.Sum256(raw)
				return `"` + hex.EncodeToString(sum[:8]) + `"`
			}
			return ""
		}
		matchesETag := func(headerVal, etag string) bool {
			for _, part := range strings.Split(headerVal, ",") {
				cand := strings.TrimSpace(strings.TrimPrefix(strings.TrimSpace(part), "W/"))
				if cand == "*" || (etag != "" && cand == etag) {
					return true
				}
			}
			return false
		}
		r.Get("/*", func(w http.ResponseWriter, req *http.Request) {
			cleanPath := strings.TrimPrefix(req.URL.Path, "/")
			if cleanPath == "" {
				cleanPath = "index.html"
			}
			if f, err := g.staticFS.Open(cleanPath); err == nil {
				_ = f.Close()
				if etag := computePathETag(cleanPath); etag != "" {
					w.Header().Set("ETag", etag)
					if cleanPath != "index.html" && matchesETag(req.Header.Get("If-None-Match"), etag) {
						w.Header().Set("Cache-Control", "no-cache, must-revalidate")
						w.WriteHeader(http.StatusNotModified)
						return
					}
				}
				if cleanPath == "index.html" {
					w.Header().Set("Cache-Control", "no-store, no-cache, must-revalidate")
					w.Header().Set("Pragma", "no-cache")
				} else {
					w.Header().Set("Cache-Control", "no-cache, must-revalidate")
				}
				fileServer.ServeHTTP(w, req)
				return
			}
			if etag := computePathETag("index.html"); etag != "" {
				w.Header().Set("ETag", etag)
			}
			w.Header().Set("Cache-Control", "no-store, no-cache, must-revalidate")
			w.Header().Set("Pragma", "no-cache")
			req.URL.Path = "/"
			fileServer.ServeHTTP(w, req)
		})
	}

	return r
}

func (g *GatewayServer) handleGatewayPublicKey(w http.ResponseWriter, r *http.Request) {
	if !security.VerifyS2SKey(g.cfg.S2SSharedKey, r.Header.Get(security.S2SKeyHeader)) {
		httpx.Error(w, http.StatusUnauthorized, "credencial S2S inválida")
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":           true,
		"publicKeyHex": hex.EncodeToString(g.pubKey),
	})
}
