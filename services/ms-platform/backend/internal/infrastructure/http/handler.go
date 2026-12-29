package httpadapter

import (
	"crypto/ed25519"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"ms-platform/internal/application"
	"ms-platform/internal/domain"
	"ms-platform/internal/platform/config"
	"ms-platform/internal/platform/httpx"
	"ms-platform/internal/platform/runtimeassets"
	"ms-platform/internal/platform/security"
)

type Handler struct {
	app *application.Service
	cfg config.ServiceConfig
	pub ed25519.PublicKey
	rg  *security.ReplayGuard
}

func NewHandler(app *application.Service, cfg config.ServiceConfig, pub ed25519.PublicKey, rg *security.ReplayGuard) *Handler {
	return &Handler{app: app, cfg: cfg, pub: pub, rg: rg}
}

func (h *Handler) Router() http.Handler {
	r := chi.NewRouter()
	r.Use(middleware.Recoverer)
	r.Use(httpx.CORS(h.cfg.AllowedOrigins))

	healthFn := func(w http.ResponseWriter, _ *http.Request) {
		httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "service": "ms-platform"})
	}
	r.Get("/health", healthFn)
	r.Get("/api/v1/platform/health", healthFn)

	r.Group(func(pr chi.Router) {
		pr.Use(httpx.RequireServicePassport("ms-platform", h.pub, h.cfg.S2SSharedKey, h.rg))
		h.mountRoutes(pr)
		pr.Route("/api/v1/platform", h.mountRoutes)
	})
	return r
}

func (h *Handler) mountRoutes(r chi.Router) {
	r.Get("/manifest", func(w http.ResponseWriter, req *http.Request) {
		body, err := runtimeassets.ManifestBytes()
		if err != nil {
			httpx.Error(w, http.StatusNotFound, "manifest no disponible")
			return
		}
		writeAsset(w, req, "application/json; charset=utf-8", body, runtimeassets.ComputeETag(body))
	})
	r.Get("/ui-sdk.js", servePublic("ui-sdk.js", "application/javascript; charset=utf-8"))
	r.Get("/react-shim.js", servePublic("react-shim.js", "application/javascript; charset=utf-8"))
	r.Get("/react-dom-shim.js", servePublic("react-dom-shim.js", "application/javascript; charset=utf-8"))
	r.Get("/jsx-runtime-shim.js", servePublic("jsx-runtime-shim.js", "application/javascript; charset=utf-8"))
	r.Get("/theme.css", servePublic("theme.css", "text/css; charset=utf-8"))
	r.Get("/ui-sdk.d.ts", servePublic("ui-sdk.d.ts", "text/plain; charset=utf-8"))
	r.Get("/contracts", func(w http.ResponseWriter, _ *http.Request) {
		httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "contracts": h.app.ListContracts()})
	})
	r.Post("/contracts/register", func(w http.ResponseWriter, req *http.Request) {
		var spec domain.S2SContractSpec
		if err := httpx.Decode(w, req, &spec); err != nil {
			httpx.RespondError(w, err)
			return
		}
		saved, err := h.app.RegisterContract(spec)
		if err != nil {
			httpx.RespondError(w, err)
			return
		}
		httpx.JSON(w, http.StatusCreated, map[string]any{"ok": true, "contract": saved})
	})
	r.Post("/contracts/validate", func(w http.ResponseWriter, req *http.Request) {
		var body struct {
			ContractKey string         `json:"contractKey"`
			Payload     map[string]any `json:"payload"`
		}
		if err := httpx.Decode(w, req, &body); err != nil {
			httpx.RespondError(w, err)
			return
		}
		res, err := h.app.ValidatePayload(body.ContractKey, body.Payload)
		if err != nil {
			httpx.RespondError(w, err)
			return
		}
		httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "validation": res})
	})
	r.Get("/standards", func(w http.ResponseWriter, _ *http.Request) {
		httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "standards": h.app.ListStandards()})
	})
}

func servePublic(filename, contentType string) http.HandlerFunc {
	return func(w http.ResponseWriter, req *http.Request) {
		body, etag, err := runtimeassets.PublicFile(filename)
		if err != nil {
			httpx.Error(w, http.StatusNotFound, "recurso de plataforma no disponible")
			return
		}
		writeAsset(w, req, contentType, body, etag)
	}
}

func writeAsset(w http.ResponseWriter, r *http.Request, contentType string, body []byte, etag string) {
	w.Header().Set("Content-Type", contentType)
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Cache-Control", "no-cache, must-revalidate")
	w.Header().Set("ETag", etag)
	if r != nil {
		if inm := r.Header.Get("If-None-Match"); inm != "" {
			for _, candidate := range strings.Split(inm, ",") {
				c := strings.TrimPrefix(strings.TrimSpace(candidate), "W/")
				if c == etag || c == "*" {
					w.WriteHeader(http.StatusNotModified)
					return
				}
			}
		}
	}
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(body)
}
