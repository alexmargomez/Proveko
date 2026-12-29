package httpadapter

import (
	"github.com/go-chi/chi/v5"
	"ms-core/internal/application"
	"ms-core/internal/domain"
	"ms-core/internal/platform/apperr"
	"ms-core/internal/platform/authguard"
	"ms-core/internal/platform/httpx"
	"ms-core/internal/platform/security"
	"net/http"
	"path"
	"strings"
)

func (g *GatewayServer) handleImpersonateByURL(w http.ResponseWriter, r *http.Request) {
	tc, err := g.authenticateRequest(r)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	g.finishImpersonate(w, r, tc, chi.URLParam(r, "tenantId"), "", "", 0)
}

func (g *GatewayServer) finishImpersonate(w http.ResponseWriter, r *http.Request, tc authguard.TenantContext, targetTenantID, mode, reason string, durationMinutes int) {
	if strings.TrimSpace(mode) == "" && tc.Role == domain.RoleSuperAdmin {
		mode = "readwrite"
	}
	out, err := g.svc.StartSupportImpersonation(r.Context(), tc, targetTenantID, mode, reason, durationMinutes)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	tok, err := g.issueAuthSession(w, r, out)
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "No fue posible actualizar la sesión")
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":                  true,
		"plane":               out.Plane,
		"token":               tok,
		"role":                out.Role,
		"internalRole":        out.InternalRole,
		"platformRole":        out.PlatformRole,
		"platformPermissions": out.PlatformPermissions,
		"impersonating":       out.Impersonating,
		"impersonationMode":   out.ImpersonationMode,
		"impersonationReason": out.ImpersonationReason,
		"username":            out.Username,
		"isCompanyAdmin":      out.IsCompanyAdmin,
		"tenant":              out.Tenant,
		"companyTenant":       out.CompanyTenant,
	})
}

func (g *GatewayServer) handleUpdateSubscriptions(w http.ResponseWriter, r *http.Request) {
	tc, err := g.authenticateRequest(r)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	tID := chi.URLParam(r, "tenantId")
	var body struct {
		ActiveServices   []string `json:"activeServices"`
		ActiveModules    []string `json:"activeModules"`
		ActiveSubmodules []string `json:"activeSubmodules"`
		ActiveFeatures   []string `json:"activeFeatures"`
	}
	if err := httpx.Decode(w, r, &body); err != nil {
		httpx.RespondError(w, err)
		return
	}
	ten, err := g.svc.UpdateSubscriptions(r.Context(), tc.Role, tID, body.ActiveServices, body.ActiveModules, body.ActiveSubmodules, body.ActiveFeatures)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":     true,
		"tenant": ten,
	})
}

func (g *GatewayServer) handleUpdateTenantStatus(w http.ResponseWriter, r *http.Request) {
	tc, err := g.authenticateRequest(r)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	tID := chi.URLParam(r, "tenantId")
	var body struct {
		Status string `json:"status"`
	}
	if err := httpx.Decode(w, r, &body); err != nil {
		httpx.RespondError(w, err)
		return
	}
	ten, err := g.svc.SetTenantStatus(r.Context(), tc.Role, tID, body.Status)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":     true,
		"tenant": ten,
	})
}

func (g *GatewayServer) handleServiceProxy(w http.ResponseWriter, r *http.Request) {
	tc, err := g.authenticateRequest(r)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}

	if tc.Impersonating && strings.EqualFold(tc.ImpersonationMode, "readonly") &&
		r.Method != http.MethodGet && r.Method != http.MethodHead && r.Method != http.MethodOptions {
		httpx.Error(w, http.StatusForbidden, "Sesión de soporte en modo SOLO LECTURA: las operaciones de escritura están bloqueadas")
		return
	}

	cleanPath := path.Clean("/" + strings.TrimLeft(r.URL.Path, "/"))
	if strings.Contains(cleanPath, "/internal-s2s") {
		httpx.Error(w, http.StatusForbidden, "Ruta reservada exclusivamente al bus interno S2S")
		return
	}

	serviceKey, prefix, entry, found := g.matchServiceRoute(cleanPath)
	if !found {
		httpx.Error(w, http.StatusNotFound, "Ruta de servicio no registrada")
		return
	}
	if !containsExact(tc.ActiveServices, serviceKey) {
		httpx.Error(w, http.StatusForbidden, "No tienes acceso habilitado al área de "+g.svc.ServiceDisplayName(serviceKey))
		return
	}
	if entry.proxy == nil {
		httpx.Error(w, http.StatusBadGateway, "Servicio temporalmente no disponible ("+prefix+")")
		return
	}

	passportTok, err := security.SignPassport(g.privKey, security.PassportClaims{
		Plane:             tc.Plane,
		TenantID:          tc.TenantID,
		UserID:            tc.UserID,
		DBName:            tc.DBName,
		Username:          tc.Username,
		Role:              tc.Role,
		Impersonating:     tc.Impersonating,
		ImpersonationMode: tc.ImpersonationMode,
		Audience:          serviceKey,
		ActiveServices:    tc.ActiveServices,
		ActiveModules:     tc.ActiveModules,
		ActiveSubmodules:  tc.ActiveSubmodules,
		ActiveFeatures:    tc.ActiveFeatures,
	}, passportTTL)
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "Error al firmar pasaporte S2S")
		return
	}

	r.URL.Path = cleanPath
	r.URL.RawPath = ""
	r.Header.Del(security.PassportHeader)
	r.Header.Del(security.S2SKeyHeader)
	r.Header.Set(security.PassportHeader, passportTok)
	r.Header.Set(security.S2SKeyHeader, g.cfg.S2SSharedKey)
	entry.proxy.ServeHTTP(w, r)
}

func (g *GatewayServer) matchServiceRoute(reqPath string) (string, string, upstreamEntry, bool) {
	for _, m := range g.cat.Catalog() {
		pfx := "/" + strings.Trim(m.APIPrefix, "/")
		if reqPath == pfx || strings.HasPrefix(reqPath, pfx+"/") {
			g.mu.RLock()
			up := g.upstreams[pfx]
			g.mu.RUnlock()
			return m.ServiceKey, pfx, up, true
		}
	}
	return "", "", upstreamEntry{}, false
}

func (g *GatewayServer) issueAuthSession(w http.ResponseWriter, r *http.Request, out application.AuthOutput) (string, error) {
	plane := out.Plane
	if plane == "" {
		if out.Role == domain.RoleSuperAdmin {
			plane = domain.PlanePlatform
		} else {
			plane = domain.PlaneTenant
		}
	}
	claims := authguard.TenantContext{
		Plane:                plane,
		UserID:               out.UserID,
		Username:             out.Username,
		FullName:             out.FullName,
		Role:                 out.Role,
		InternalRole:         out.InternalRole,
		IsCompanyAdmin:       out.IsCompanyAdmin,
		IsDemo:               out.IsDemo,
		SessionVersion:       out.SessionVersion,
		TenantSessionVersion: out.TenantSessionVersion,
		PlatformRole:         out.PlatformRole,
		PlatformPermissions:  out.PlatformPermissions,
		AllowedTenants:       out.AllowedTenants,
		RequireDataReason:    out.RequireDataReason,
		Impersonating:        out.Impersonating,
		ImpersonationMode:    out.ImpersonationMode,
		ImpersonationReason:  out.ImpersonationReason,
	}
	if out.Tenant != nil {
		claims.TenantID = out.Tenant.TenantID
		claims.DBName = out.Tenant.DBName
		claims.ActiveServices = out.Tenant.ActiveServices
		claims.ActiveModules = out.Tenant.ActiveModules
		claims.ActiveSubmodules = out.Tenant.ActiveSubmodules
		claims.ActiveFeatures = out.Tenant.ActiveFeatures
	}
	ttl := sessionTTL
	if out.SessionTTL > 0 {
		ttl = out.SessionTTL
	}
	tok, err := authguard.SignJWT(g.cfg.JWTSecret, claims, ttl)
	if err != nil {
		return "", err
	}
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    tok,
		Path:     "/",
		MaxAge:   int(ttl.Seconds()),
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
		Secure:   r.TLS != nil || strings.EqualFold(r.Header.Get("X-Forwarded-Proto"), "https"),
	})
	return tok, nil
}

func (g *GatewayServer) authenticateRequest(r *http.Request) (authguard.TenantContext, error) {
	rawTok := ""
	authHdr := strings.TrimSpace(r.Header.Get("Authorization"))
	if strings.HasPrefix(authHdr, "Bearer ") {
		rawTok = strings.TrimSpace(strings.TrimPrefix(authHdr, "Bearer "))
	} else if c, err := r.Cookie(sessionCookieName); err == nil && strings.TrimSpace(c.Value) != "" {
		rawTok = strings.TrimSpace(c.Value)
	}
	if rawTok == "" {
		return authguard.TenantContext{}, apperr.Unauthorized("Autenticación requerida")
	}

	tc, err := authguard.VerifyJWT(g.cfg.JWTSecret, rawTok)
	if err != nil {
		return authguard.TenantContext{}, apperr.Unauthorized("Sesión inválida o expirada")
	}
	resolved, _, err := g.svc.ResolveLiveSession(r.Context(), tc)
	if err != nil {
		return authguard.TenantContext{}, err
	}
	return resolved, nil
}

func containsExact(list []string, target string) bool {
	for _, s := range list {
		if s == target {
			return true
		}
	}
	return false
}
