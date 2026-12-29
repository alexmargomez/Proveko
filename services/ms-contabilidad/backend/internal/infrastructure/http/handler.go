package httpadapter

import (
	"crypto/ed25519"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"ms-contabilidad/internal/platform/runtimeassets"
	"ms-contabilidad/internal/application"
	"ms-contabilidad/internal/domain"
	"ms-contabilidad/internal/platform/httpx"
	"ms-contabilidad/internal/platform/security"
)

const (
	ServiceKey = "ms-contabilidad"
	APIPrefix  = "/api/v1/contabilidad"
)

type Handler struct {
	lookups domain.LookupsPort
	app            *application.Service
	pubKey         ed25519.PublicKey
	s2sKey         string
	replay         *security.ReplayGuard
	allowedOrigins []string
}

func NewHandler(
	app *application.Service,
	pubKey ed25519.PublicKey,
	s2sKey string,
	replay *security.ReplayGuard,
	allowedOrigins []string,
) *Handler {
	h := &Handler{
		app:            app,
		pubKey:         pubKey,
		s2sKey:         s2sKey,
		replay:         replay,
		allowedOrigins: allowedOrigins,
	}
	return h
}

func (h *Handler) routes() http.Handler {
	r := chi.NewRouter()
	r.Use(middleware.Recoverer)
	r.Use(httpx.CORS(h.allowedOrigins))

	healthFn := func(w http.ResponseWriter, _ *http.Request) {
		httpx.JSON(w, http.StatusOK, map[string]any{
			"ok":      true,
			"service": ServiceKey,
		})
	}
	r.Get("/health", healthFn)
	r.Get(APIPrefix+"/health", healthFn)

	r.Group(func(pr chi.Router) {
		pr.Use(httpx.RequireServicePassport(ServiceKey, h.pubKey, h.s2sKey, h.replay))
		h.mountProtected(pr)
		pr.Route(APIPrefix, func(sr chi.Router) {
			h.mountProtected(sr)
		})
	})

	return r
}

func (h *Handler) mountProtected(r chi.Router) {
	r.Get("/manifest", h.handleManifest)
	r.Get("/ui.js", h.handleUIBundle)
	r.Get("/lookups", h.handleLookups)
	r.Get("/all", h.handleGetAll)
	r.Post("/puc", h.handleCreatePucAccount)
	r.Post("/vouchers", h.handleCreateVoucher)
	r.Post("/retentions", h.handleCreateRetention)
	r.Post("/working-papers", h.handleCreateWorkingPaper)
	r.Post("/periods/close", h.handleClosePeriod)
	r.Delete("/periods/{periodYm}", h.handleReopenPeriod)
	r.Get("/nit/validate", h.handleValidateNit)
	r.Post("/ugpp/audit", h.handleAuditUgpp)
	r.Post("/tax-planning/rst", h.handleSimulateRst)
	r.Post("/sanctions/calculate", h.handleCalculateSanction)
}

func (h *Handler) handleManifest(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(http.StatusOK)
	if raw, err := runtimeassets.ManifestBytes(); err == nil { _, _ = w.Write(raw) } else { httpx.Error(w, http.StatusNotFound, "manifest no disponible") }
}

func (h *Handler) handleUIBundle(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "application/javascript; charset=utf-8")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Cache-Control", "no-cache")
	raw, etag, err := runtimeassets.PublicFile("ui.js")
	if err != nil {
		httpx.Error(w, http.StatusNotFound, "bundle UI no disponible")
		return
	}
	w.Header().Set("ETag", etag)
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(raw)
}

func (h *Handler) handleGetAll(w http.ResponseWriter, r *http.Request) {
	state, err := h.app.GetAll(r.Context())
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":                  true,
		"nextCode":            state.NextCode,
		"nextVoucherCode":     state.NextVoucherCode,
		"nextRetentionCode":   state.NextRetentionCode,
		"nextPaperCode":       state.NextPaperCode,
		"defaultUvt":          state.DefaultUvt,
		"defaultSmmlv":        state.DefaultSmmlv,
		"pucAccounts":         state.PucAccounts,
		"vouchers":            state.Vouchers,
		"balances":            state.Balances,
		"financialStatements": state.FinancialStatements,
		"retentions":          state.Retentions,
		"workingPapers":       state.WorkingPapers,
		"closedPeriods":       state.ClosedPeriods,
		"exogenaDraft":        state.ExogenaDraft,
		"daneMunicipalities":  state.DaneMunicipalities,
	})
}

func (h *Handler) handleCreatePucAccount(w http.ResponseWriter, r *http.Request) {
	var in domain.CreatePucAccountInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	created, err := h.app.CreatePucAccount(r.Context(), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusCreated, map[string]any{
		"ok":         true,
		"pucAccount": created,
	})
}

func (h *Handler) handleCreateVoucher(w http.ResponseWriter, r *http.Request) {
	var in domain.CreateVoucherInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	created, err := h.app.CreateVoucher(r.Context(), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusCreated, map[string]any{
		"ok":      true,
		"voucher": created,
	})
}

func (h *Handler) handleCreateRetention(w http.ResponseWriter, r *http.Request) {
	var in domain.CreateRetentionInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	created, err := h.app.CreateRetention(r.Context(), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusCreated, map[string]any{
		"ok":        true,
		"retention": created,
	})
}

func (h *Handler) handleCreateWorkingPaper(w http.ResponseWriter, r *http.Request) {
	var in domain.CreateWorkingPaperInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	created, err := h.app.CreateWorkingPaper(r.Context(), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusCreated, map[string]any{
		"ok":           true,
		"workingPaper": created,
	})
}

func (h *Handler) handleClosePeriod(w http.ResponseWriter, r *http.Request) {
	var in domain.ClosePeriodInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	closed, err := h.app.ClosePeriod(r.Context(), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusCreated, map[string]any{
		"ok":           true,
		"closedPeriod": closed,
	})
}

func (h *Handler) handleReopenPeriod(w http.ResponseWriter, r *http.Request) {
	periodYM := chi.URLParam(r, "periodYm")
	if err := h.app.ReopenPeriod(r.Context(), periodYM); err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (h *Handler) handleValidateNit(w http.ResponseWriter, r *http.Request) {
	res, err := h.app.ValidateNit(r.Context(), r.URL.Query().Get("nit"))
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":     true,
		"result": res,
	})
}

func (h *Handler) handleAuditUgpp(w http.ResponseWriter, r *http.Request) {
	var in domain.UgppAuditInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	res, err := h.app.AuditUgpp(r.Context(), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":     true,
		"result": res,
	})
}

func (h *Handler) handleSimulateRst(w http.ResponseWriter, r *http.Request) {
	var in domain.RstSimulationInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	res, err := h.app.SimulateRst(r.Context(), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":     true,
		"result": res,
	})
}

func (h *Handler) handleCalculateSanction(w http.ResponseWriter, r *http.Request) {
	var in domain.SanctionCalcInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	res, err := h.app.CalculateSanction(r.Context(), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":     true,
		"result": res,
	})
}
