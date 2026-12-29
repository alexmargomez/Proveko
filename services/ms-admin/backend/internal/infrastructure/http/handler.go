package httpadapter

import (
	"context"
	"crypto/ed25519"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"ms-admin/internal/application"
	"ms-admin/internal/domain"
	"ms-admin/internal/platform/config"
	"ms-admin/internal/platform/httpx"
	"ms-admin/internal/platform/security"
	"net/http"
	"strings"
)

type actorCtxKey struct{}

type Handler struct {
	cfg    config.ServiceConfig
	pubKey ed25519.PublicKey
	replay *security.ReplayGuard
	svc    *application.AdminService
}

func NewHandler(cfg config.ServiceConfig, pubKey ed25519.PublicKey, replay *security.ReplayGuard, svc *application.AdminService) *Handler {
	return &Handler{
		cfg:    cfg,
		pubKey: pubKey,
		replay: replay,
		svc:    svc,
	}
}

func (h *Handler) Router() http.Handler {
	r := chi.NewRouter()
	r.Use(middleware.Recoverer)

	r.Get("/health", func(w http.ResponseWriter, _ *http.Request) {
		httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "service": "ms-admin"})
	})
	r.Get("/api/v1/health", func(w http.ResponseWriter, _ *http.Request) {
		httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "service": "ms-admin"})
	})

	r.Route("/api/v1/admin", func(ar chi.Router) {
		ar.Use(h.passportMiddleware)

		ar.Get("/client-announcements", h.handleClientAnnouncements)
		ar.Get("/overview", h.handleOverview)
		ar.Get("/services/health", h.handleServicesHealth)
		ar.Get("/activation-requests", h.handleActivationRequests)

		ar.Get("/tenants", h.handleListTenants)
		ar.Post("/tenants", h.handleCreateTenant)
		ar.Get("/tenants/{tenantId}", h.handleGetTenant)
		ar.Put("/tenants/{tenantId}/subscriptions", h.handleUpdateSubscriptions)
		ar.Put("/tenants/{tenantId}/status", h.handleUpdateTenantStatus)
		ar.Put("/tenants/{tenantId}/billing", h.handleUpdateTenantBilling)
		ar.Put("/tenants/{tenantId}/quotas", h.handleUpdateTenantQuotas)
		ar.Put("/tenants/{tenantId}/maintenance", h.handleUpdateTenantMaintenance)
		ar.Post("/tenants/{tenantId}/revoke-sessions", h.handleRevokeTenantSessions)
		ar.Get("/tenants/{tenantId}/metadata", h.handleGetTenantMetadata)
		ar.Put("/tenants/{tenantId}/metadata", h.handleUpdateTenantMetadata)

		ar.Get("/tenants/{tenantId}/users", h.handleListTenantUsers)
		ar.Post("/tenants/{tenantId}/users", h.handleCreateTenantUser)
		ar.Put("/tenants/{tenantId}/users/{userId}", h.handleUpdateTenantUser)
		ar.Delete("/tenants/{tenantId}/users/{userId}", h.handleDeleteTenantUser)
		ar.Post("/tenants/{tenantId}/users/{userId}/reset-password", h.handleResetTenantUserPassword)
		ar.Post("/tenants/{tenantId}/users/{userId}/revoke-sessions", h.handleRevokeTenantUserSessions)

		ar.Get("/exports", h.handleListAllExports)
		ar.Post("/tenants/{tenantId}/exports", h.handleCreateExport)
		ar.Get("/tenants/{tenantId}/exports", h.handleListExports)
		ar.Get("/exports/{jobId}/download", h.handleDownloadExport)

		ar.Get("/catalog", h.handleGetCatalog)
		ar.Put("/catalog/overrides", h.handleSaveCatalogOverrides)

		ar.Get("/feature-flags", h.handleListFeatureFlags)
		ar.Put("/feature-flags", h.handleUpsertFeatureFlag)
		ar.Delete("/feature-flags/{flagKey}", h.handleDeleteFeatureFlag)

		ar.Get("/announcements", h.handleListAnnouncements)
		ar.Post("/announcements", h.handleCreateAnnouncement)
		ar.Put("/announcements/{announcementId}", h.handleUpdateAnnouncement)
		ar.Delete("/announcements/{announcementId}", h.handleDeleteAnnouncement)

		ar.Get("/staff/permissions", h.handleListPermissions)
		ar.Get("/staff/roles", h.handleListRoles)
		ar.Post("/staff/roles", h.handleCreateRole)
		ar.Put("/staff/roles/{roleKey}", h.handleUpdateRole)
		ar.Delete("/staff/roles/{roleKey}", h.handleDeleteRole)

		ar.Get("/staff/users", h.handleListStaffUsers)
		ar.Post("/staff/users", h.handleCreateStaffUser)
		ar.Put("/staff/users/{userId}", h.handleUpdateStaffUser)
		ar.Post("/staff/users/{userId}/revoke-sessions", h.handleRevokeStaffUserSessions)
		ar.Post("/staff/users/{userId}/totp/setup", h.handleSetupStaffUserTOTP)
		ar.Delete("/staff/users/{userId}/totp", h.handleDisableStaffUserTOTP)

		ar.Get("/me", h.handleGetMyAccount)
		ar.Post("/me/totp/setup", h.handleSetupMyTOTP)
		ar.Delete("/me/totp", h.handleDisableMyTOTP)
		ar.Put("/me/password", h.handleChangeMyPassword)

		ar.Get("/audit", h.handleListAudit)
		ar.Get("/audit/export-csv", h.handleExportAuditCSV)
	})

	return r
}

func (h *Handler) passportMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !security.VerifyS2SKey(h.cfg.S2SSharedKey, r.Header.Get(security.S2SKeyHeader)) {
			httpx.Error(w, http.StatusUnauthorized, "credencial S2S inválida en ms-admin")
			return
		}
		rawPassport := strings.TrimSpace(r.Header.Get(security.PassportHeader))
		claims, err := security.VerifyPassport(h.pubKey, rawPassport, "ms-admin", h.replay)
		if err != nil {
			httpx.Error(w, http.StatusUnauthorized, "pasaporte administrativo inválido: "+err.Error())
			return
		}
		ip := r.Header.Get("X-Forwarded-For")
		if ip == "" {
			ip = r.RemoteAddr
		}
		actor := domain.ActorContext{
			Plane:               claims.Plane,
			UserID:              claims.UserID,
			Email:               claims.Username,
			Role:                claims.Role,
			PlatformRole:        claims.PlatformRole,
			PlatformPermissions: claims.PlatformPermissions,
			AllowedTenants:      claims.AllowedTenants,
			RequireDataReason:   claims.RequireDataReason,
			TenantID:            claims.TenantID,
			IPAddress:           ip,
			UserAgent:           r.UserAgent(),
		}
		ctx := context.WithValue(r.Context(), actorCtxKey{}, actor)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func actorFrom(r *http.Request) domain.ActorContext {
	if a, ok := r.Context().Value(actorCtxKey{}).(domain.ActorContext); ok {
		return a
	}
	return domain.ActorContext{}
}

func (h *Handler) handleClientAnnouncements(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	list, err := h.svc.ListClientAnnouncements(r.Context(), actor.TenantID)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "announcements": list})
}

func (h *Handler) handleOverview(w http.ResponseWriter, r *http.Request) {
	out, err := h.svc.Overview(r.Context(), actorFrom(r))
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) handleServicesHealth(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	if err := h.svc.RequirePermission(actor, "plataforma.salud_servicios"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	h.proxyToCore(w, r, "GET", "/api/v1/core/internal-admin/services/health", nil)
}

func (h *Handler) handleActivationRequests(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	if err := h.svc.RequirePermission(actor, "empresas.ver"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	h.proxyToCore(w, r, "GET", "/api/v1/core/internal-admin/activation-requests", nil)
}

func (h *Handler) handleListTenants(w http.ResponseWriter, r *http.Request) {
	status, payload, err := h.svc.ListScopedTenants(r.Context(), actorFrom(r))
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleGetTenant(w http.ResponseWriter, r *http.Request) {
	status, payload, err := h.svc.GetTenantDetail(r.Context(), actorFrom(r), chi.URLParam(r, "tenantId"))
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleCreateTenant(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	if err := h.svc.RequirePermission(actor, "empresas.crear"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	var body map[string]any
	if err := decodeMap(w, r, &body); err != nil {
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "POST", "/api/v1/core/internal-admin/tenants", body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		tID := nestedString(payload, "tenant", "tenantId")
		h.svc.Audit(r.Context(), actor, "empresas.crear", "tenant", tID, tID, "", nil, map[string]any{
			"companyName": body["companyName"],
			"nit":         body["nit"],
		}, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleUpdateSubscriptions(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	tID := chi.URLParam(r, "tenantId")
	if err := h.svc.RequirePermission(actor, "empresas.editar_suscripcion"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	if err := h.svc.RequireTenantScope(actor, tID); err != nil {
		httpx.RespondError(w, err)
		return
	}
	var body map[string]any
	if err := decodeMap(w, r, &body); err != nil {
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "PUT", "/api/v1/core/internal-admin/tenants/"+tID+"/subscriptions", body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "empresas.editar_suscripcion", "tenant", tID, tID, strFromMap(body, "reason"), nil, body, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleUpdateTenantStatus(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	tID := chi.URLParam(r, "tenantId")
	if err := h.svc.RequirePermission(actor, "empresas.suspender"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	if err := h.svc.RequireTenantScope(actor, tID); err != nil {
		httpx.RespondError(w, err)
		return
	}
	var body map[string]any
	if err := decodeMap(w, r, &body); err != nil {
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "PUT", "/api/v1/core/internal-admin/tenants/"+tID+"/status", body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "empresas.suspender", "tenant", tID, tID, strFromMap(body, "reason"), nil, body, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleUpdateTenantQuotas(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	tID := chi.URLParam(r, "tenantId")
	if err := h.svc.RequirePermission(actor, "empresas.editar_cuotas"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	if err := h.svc.RequireTenantScope(actor, tID); err != nil {
		httpx.RespondError(w, err)
		return
	}
	var body map[string]any
	if err := decodeMap(w, r, &body); err != nil {
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "PUT", "/api/v1/core/internal-admin/tenants/"+tID+"/quotas", body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "empresas.editar_cuotas", "tenant", tID, tID, strFromMap(body, "reason"), nil, body, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleUpdateTenantMaintenance(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	tID := chi.URLParam(r, "tenantId")
	if err := h.svc.RequirePermission(actor, "empresas.mantenimiento"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	if err := h.svc.RequireTenantScope(actor, tID); err != nil {
		httpx.RespondError(w, err)
		return
	}
	var body map[string]any
	if err := decodeMap(w, r, &body); err != nil {
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "PUT", "/api/v1/core/internal-admin/tenants/"+tID+"/maintenance", body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "empresas.mantenimiento", "tenant", tID, tID, strFromMap(body, "reason"), nil, body, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleRevokeTenantSessions(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	tID := chi.URLParam(r, "tenantId")
	if err := h.svc.RequirePermission(actor, "usuarios_cliente.revocar_sesiones"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	if err := h.svc.RequireTenantScope(actor, tID); err != nil {
		httpx.RespondError(w, err)
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "POST", "/api/v1/core/internal-admin/tenants/"+tID+"/revoke-sessions", nil)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "usuarios_cliente.revocar_sesiones", "tenant", tID, tID, "", nil, payload, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleGetTenantMetadata(w http.ResponseWriter, r *http.Request) {
	meta, err := h.svc.GetTenantMetadata(r.Context(), actorFrom(r), chi.URLParam(r, "tenantId"))
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "metadata": meta})
}
