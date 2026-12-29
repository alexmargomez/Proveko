package httpadapter

import (
	"context"
	"github.com/go-chi/chi/v5"
	"ms-core/internal/application"
	"ms-core/internal/domain"
	"ms-core/internal/platform/apperr"
	"ms-core/internal/platform/authguard"
	"ms-core/internal/platform/httpx"
	"ms-core/internal/platform/security"
	"net/http"
	"strings"
	"time"
)

func (g *GatewayServer) handleInternalUpdateTenantUser(w http.ResponseWriter, r *http.Request) {
	tID := chi.URLParam(r, "tenantId")
	uID := chi.URLParam(r, "userId")
	var in domain.UpdateTenantUserInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	usr, err := g.svc.UpdateCompanyUser(r.Context(), authguard.TenantContext{Role: domain.RoleSuperAdmin}, tID, uID, in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "user": usr})
}

func (g *GatewayServer) handleInternalResetTenantUserPassword(w http.ResponseWriter, r *http.Request) {
	tID := chi.URLParam(r, "tenantId")
	uID := chi.URLParam(r, "userId")
	var body struct {
		Password string `json:"password"`
	}
	if err := httpx.Decode(w, r, &body); err != nil {
		httpx.RespondError(w, err)
		return
	}
	usr, err := g.svc.AdminResetTenantUserPassword(r.Context(), tID, uID, body.Password)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "user": usr})
}

func (g *GatewayServer) handleInternalRevokeTenantUserSessions(w http.ResponseWriter, r *http.Request) {
	tID := chi.URLParam(r, "tenantId")
	uID := chi.URLParam(r, "userId")
	ver, err := g.svc.RevokeTenantUserSessions(r.Context(), tID, uID)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "sessionVersion": ver})
}

func (g *GatewayServer) handleInternalListPlatformPermissions(w http.ResponseWriter, _ *http.Request) {
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":          true,
		"permissions": domain.OfficialPlatformPermissions(),
	})
}

func (g *GatewayServer) handleInternalListPlatformRoles(w http.ResponseWriter, r *http.Request) {
	roles, err := g.svc.ListPlatformRoles(r.Context())
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "roles": roles})
}

func (g *GatewayServer) handleInternalCreatePlatformRole(w http.ResponseWriter, r *http.Request) {
	var in domain.CreatePlatformRoleInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	role, err := g.svc.CreatePlatformRole(r.Context(), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusCreated, map[string]any{"ok": true, "role": role})
}

func (g *GatewayServer) handleInternalUpdatePlatformRole(w http.ResponseWriter, r *http.Request) {
	roleKey := chi.URLParam(r, "roleKey")
	var in domain.UpdatePlatformRoleInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	role, err := g.svc.UpdatePlatformRole(r.Context(), roleKey, in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "role": role})
}

func (g *GatewayServer) handleInternalDeletePlatformRole(w http.ResponseWriter, r *http.Request) {
	if err := g.svc.DeletePlatformRole(r.Context(), chi.URLParam(r, "roleKey")); err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (g *GatewayServer) handleInternalListPlatformUsers(w http.ResponseWriter, r *http.Request) {
	users, err := g.svc.ListPlatformUsers(r.Context())
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "users": users})
}

func (g *GatewayServer) handleInternalCreatePlatformUser(w http.ResponseWriter, r *http.Request) {
	var in domain.CreatePlatformUserInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	u, err := g.svc.CreatePlatformUser(r.Context(), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusCreated, map[string]any{"ok": true, "user": u})
}

func (g *GatewayServer) handleInternalUpdatePlatformUser(w http.ResponseWriter, r *http.Request) {
	var in domain.UpdatePlatformUserInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	u, err := g.svc.UpdatePlatformUser(r.Context(), chi.URLParam(r, "userId"), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "user": u})
}

func (g *GatewayServer) handleInternalRevokePlatformUserSessions(w http.ResponseWriter, r *http.Request) {
	ver, err := g.svc.RevokePlatformUserSessions(r.Context(), chi.URLParam(r, "userId"))
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "sessionVersion": ver})
}

func (g *GatewayServer) handleInternalSetupPlatformUserTOTP(w http.ResponseWriter, r *http.Request) {
	out, err := g.svc.SetupPlatformUserTOTP(r.Context(), chi.URLParam(r, "userId"))
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "totp": out})
}

func (g *GatewayServer) handleInternalDisablePlatformUserTOTP(w http.ResponseWriter, r *http.Request) {
	u, err := g.svc.DisablePlatformUserTOTP(r.Context(), chi.URLParam(r, "userId"))
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "user": u})
}

func (g *GatewayServer) handleInternalGetCatalog(w http.ResponseWriter, r *http.Request) {
	cat := g.svc.Catalog()
	ov, _ := g.svc.GetCatalogOverrides(r.Context())
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":        true,
		"catalog":   cat,
		"presets":   domain.OfficialBusinessPresets(cat),
		"pricing":   domain.DefaultPricingMatrixCOP(),
		"overrides": ov,
	})
}

func (g *GatewayServer) handleInternalGetCatalogOverrides(w http.ResponseWriter, r *http.Request) {
	ov, err := g.svc.GetCatalogOverrides(r.Context())
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "overrides": ov})
}

func (g *GatewayServer) handleInternalSaveCatalogOverrides(w http.ResponseWriter, r *http.Request) {
	var cfg domain.CatalogOverrideConfig
	if err := httpx.Decode(w, r, &cfg); err != nil {
		httpx.RespondError(w, err)
		return
	}
	saved, err := g.svc.SaveCatalogOverrides(r.Context(), cfg)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "overrides": saved})
}

func (g *GatewayServer) handleInternalListActivationRequests(w http.ResponseWriter, r *http.Request) {
	reqs, err := g.svc.ListActivationRequests(r.Context(), authguard.TenantContext{Role: domain.RoleSuperAdmin})
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "requests": reqs})
}

func (g *GatewayServer) handleInternalServicesHealth(w http.ResponseWriter, r *http.Request) {
	type serviceHealthItem struct {
		ServiceKey string `json:"serviceKey"`
		APIPrefix  string `json:"apiPrefix"`
		TargetURL  string `json:"targetUrl"`
		Status     string `json:"status"`
		LatencyMs  int64  `json:"latencyMs"`
	}
	g.mu.RLock()
	entries := make([]upstreamEntry, 0, len(g.byServiceID))
	for _, e := range g.byServiceID {
		entries = append(entries, e)
	}
	g.mu.RUnlock()

	client := &http.Client{Timeout: 1500 * time.Millisecond, Transport: g.transport}
	out := make([]serviceHealthItem, 0, len(entries)+1)
	out = append(out, serviceHealthItem{
		ServiceKey: "ms-core",
		APIPrefix:  "/api/v1/core",
		TargetURL:  "local",
		Status:     "UP",
		LatencyMs:  0,
	})
	for _, e := range entries {
		start := time.Now()
		status := "DOWN"
		ctx, cancel := context.WithTimeout(r.Context(), 1200*time.Millisecond)
		req, _ := http.NewRequestWithContext(ctx, http.MethodGet, strings.TrimRight(e.targetURL, "/")+"/health", nil)
		resp, err := client.Do(req)
		if err == nil && resp != nil {
			_ = resp.Body.Close()
			if resp.StatusCode >= 200 && resp.StatusCode < 500 {
				status = "UP"
			}
		} else {
			req2, _ := http.NewRequestWithContext(ctx, http.MethodGet, strings.TrimRight(e.targetURL, "/")+"/api/v1/health", nil)
			if resp2, err2 := client.Do(req2); err2 == nil && resp2 != nil {
				_ = resp2.Body.Close()
				if resp2.StatusCode >= 200 && resp2.StatusCode < 500 {
					status = "UP"
				}
			}
		}
		cancel()
		out = append(out, serviceHealthItem{
			ServiceKey: e.serviceKey,
			APIPrefix:  e.apiPrefix,
			TargetURL:  e.targetURL,
			Status:     status,
			LatencyMs:  time.Since(start).Milliseconds(),
		})
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "services": out})
}

func (g *GatewayServer) handleInternalIssueExportPassport(w http.ResponseWriter, r *http.Request) {
	var body struct {
		TenantID      string `json:"tenantId"`
		TargetService string `json:"targetService"`
		ActorEmail    string `json:"actorEmail"`
	}
	if err := httpx.Decode(w, r, &body); err != nil {
		httpx.RespondError(w, err)
		return
	}
	ten, err := g.svc.GetTenant(r.Context(), strings.TrimSpace(body.TenantID))
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	target := strings.TrimSpace(body.TargetService)
	if target == "" {
		httpx.RespondError(w, apperr.Validation("targetService requerido"))
		return
	}
	g.mu.RLock()
	entry, ok := g.byServiceID[target]
	g.mu.RUnlock()
	if !ok {
		httpx.Error(w, http.StatusNotFound, "Microservicio destino no registrado: "+target)
		return
	}
	actor := strings.TrimSpace(body.ActorEmail)
	if actor == "" {
		actor = "platform-exporter"
	}
	tok, err := security.SignPassport(g.privKey, security.PassportClaims{
		Plane:            domain.PlanePlatform,
		TenantID:         ten.TenantID,
		DBName:           ten.DBName,
		Username:         actor,
		Role:             domain.RoleSuperAdmin,
		Audience:         target,
		ActiveServices:   ten.ActiveServices,
		ActiveModules:    ten.ActiveModules,
		ActiveSubmodules: ten.ActiveSubmodules,
		ActiveFeatures:   ten.ActiveFeatures,
	}, 60*time.Second)
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "No fue posible firmar pasaporte de exportación")
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":        true,
		"passport":  tok,
		"targetUrl": entry.targetURL,
		"apiPrefix": entry.apiPrefix,
		"tenant":    ten,
	})
}

func (g *GatewayServer) issueChallengeToken(out application.AuthOutput) (string, error) {
	claims := authguard.TenantContext{
		Plane:            domain.PlanePlatform,
		UserID:           out.UserID,
		Username:         out.Username,
		FullName:         out.FullName,
		Role:             out.Role,
		PlatformRole:     out.PlatformRole,
		ChallengePurpose: "platform_totp_verify",
	}
	return authguard.SignJWT(g.cfg.JWTSecret, claims, 5*time.Minute)
}

func (g *GatewayServer) handleInternalUpdateBilling(w http.ResponseWriter, r *http.Request) {
	tID := chi.URLParam(r, "tenantId")
	var body struct {
		PaymentStatus string `json:"paymentStatus"`
	}
	if err := httpx.Decode(w, r, &body); err != nil {
		httpx.RespondError(w, err)
		return
	}
	ten, err := g.svc.SetTenantPaymentStatus(r.Context(), tID, body.PaymentStatus)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "tenant": ten})
}
