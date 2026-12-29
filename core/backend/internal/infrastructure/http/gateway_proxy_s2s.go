package httpadapter

import (
	"github.com/go-chi/chi/v5"
	"ms-core/internal/application"
	"ms-core/internal/domain"
	"ms-core/internal/platform/httpx"
	"ms-core/internal/platform/licensegate"
	"ms-core/internal/platform/security"
	"net/http"
	"path"
	"strings"
)

func (g *GatewayServer) handleGatewayRegister(w http.ResponseWriter, r *http.Request) {
	if !security.VerifyS2SKey(g.cfg.S2SSharedKey, r.Header.Get(security.S2SKeyHeader)) {
		httpx.Error(w, http.StatusUnauthorized, "credencial S2S inválida")
		return
	}
	var body struct {
		ServiceURL string                      `json:"serviceUrl"`
		Manifest   licensegate.ServiceManifest `json:"manifest"`
	}
	if err := httpx.Decode(w, r, &body); err != nil {
		httpx.RespondError(w, err)
		return
	}
	if err := licensegate.ValidateCatalog([]licensegate.ServiceManifest{body.Manifest}); err != nil {
		httpx.RespondError(w, err)
		return
	}
	if strings.TrimSpace(body.ServiceURL) == "" || strings.TrimSpace(body.Manifest.APIPrefix) == "" {
		httpx.Error(w, http.StatusBadRequest, "serviceUrl y apiPrefix son obligatorios para registrar el microservicio")
		return
	}
	if err := validateDynamicRegistration(body.Manifest, body.ServiceURL); err != nil {
		httpx.RespondError(w, err)
		return
	}
	if body.Manifest.ServiceKey != "ms-platform" && body.Manifest.ServiceKey != "ms-admin" {
		g.cat.Upsert(body.Manifest)
	}
	g.RegisterUpstream(body.Manifest.ServiceKey, body.Manifest.APIPrefix, body.ServiceURL)
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":         true,
		"registered": body.Manifest.ServiceKey,
	})
}

func (g *GatewayServer) handleSystemLicense(w http.ResponseWriter, r *http.Request) {
	if !security.VerifyS2SKey(g.cfg.S2SSharedKey, r.Header.Get(security.S2SKeyHeader)) {
		httpx.Error(w, http.StatusUnauthorized, "credencial S2S inválida")
		return
	}
	tID := chi.URLParam(r, "tenantId")
	ten, err := g.svc.GetTenant(r.Context(), tID)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":     true,
		"tenant": ten,
	})
}

func (g *GatewayServer) handlePlatformProxy(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		tc, authErr := g.authenticateRequest(r)
		if authErr != nil || tc.Role != domain.RoleSuperAdmin {
			httpx.Error(w, http.StatusForbidden, "Operación de escritura reservada a la administración de plataforma")
			return
		}
	}
	g.mu.RLock()
	entry, ok := g.byServiceID["ms-platform"]
	g.mu.RUnlock()
	if !ok || entry.proxy == nil {
		httpx.Error(w, http.StatusBadGateway, "El servicio de plataforma no está disponible temporalmente")
		return
	}
	passportTok, err := security.SignPassport(g.privKey, security.PassportClaims{
		Audience: "ms-platform",
		Scope:    "platform_public",
	}, passportTTL)
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "Error al firmar pasaporte interno")
		return
	}
	r.Header.Del(security.PassportHeader)
	r.Header.Del(security.S2SKeyHeader)
	r.Header.Set(security.PassportHeader, passportTok)
	r.Header.Set(security.S2SKeyHeader, g.cfg.S2SSharedKey)
	entry.proxy.ServeHTTP(w, r)
}

func (g *GatewayServer) handleS2SBus(w http.ResponseWriter, r *http.Request) {
	if !security.VerifyS2SKey(g.cfg.S2SSharedKey, r.Header.Get(security.S2SKeyHeader)) {
		httpx.Error(w, http.StatusUnauthorized, "acceso S2S denegado: credencial inválida")
		return
	}
	targetService := strings.TrimSpace(chi.URLParam(r, "targetService"))
	restPath := path.Clean("/" + strings.TrimLeft(chi.URLParam(r, "*"), "/"))
	if targetService == "" {
		httpx.Error(w, http.StatusBadRequest, "microservicio destino requerido")
		return
	}

	rawCallerPassport := r.Header.Get(security.PassportHeader)
	hopNonce := r.Header.Get(security.HopNonceHeader)
	hopSig := r.Header.Get(security.HopSigHeader)
	if !security.VerifyHopMAC(g.cfg.S2SSharedKey, rawCallerPassport, hopNonce, r.Method, targetService, restPath, hopSig) {
		httpx.Error(w, http.StatusUnauthorized, "acceso S2S denegado: firma de salto S2S inválida o ausente")
		return
	}
	claims, err := security.VerifyHopPassport(g.pubKey, rawCallerPassport, hopNonce, g.s2sReplay)
	if err != nil {
		httpx.Error(w, http.StatusUnauthorized, "acceso S2S denegado: pasaporte origen o hop nonce inválido")
		return
	}
	if !isAllowedS2SCall(claims.Audience, targetService) {
		httpx.Error(w, http.StatusForbidden, "acceso S2S denegado: relación entre servicios no autorizada")
		return
	}

	liveTenant, err := g.svc.GetTenant(r.Context(), claims.TenantID)
	if err != nil {
		httpx.Error(w, http.StatusUnauthorized, "empresa asociada al pasaporte no encontrada")
		return
	}
	if strings.EqualFold(strings.TrimSpace(liveTenant.Status), "SUSPENDED") {
		httpx.Error(w, http.StatusForbidden, "La suscripción de esta empresa se encuentra suspendida")
		return
	}
	if targetService != "ms-platform" && !containsExact(liveTenant.ActiveServices, targetService) {
		httpx.Error(w, http.StatusForbidden, "El microservicio "+targetService+" no está activo en la suscripción de esta empresa")
		return
	}

	g.mu.RLock()
	entry, found := g.byServiceID[targetService]
	g.mu.RUnlock()
	if !found || entry.proxy == nil {
		httpx.Error(w, http.StatusBadGateway, "Dirección de red no registrada en Gateway para "+targetService)
		return
	}

	freshPassport, err := security.SignPassport(g.privKey, security.PassportClaims{
		TenantID:         liveTenant.TenantID,
		DBName:           liveTenant.DBName,
		Username:         claims.Username,
		Role:             claims.Role,
		Audience:         targetService,
		Scope:            security.ScopeS2SInternal,
		ActiveServices:   liveTenant.ActiveServices,
		ActiveModules:    liveTenant.ActiveModules,
		ActiveSubmodules: liveTenant.ActiveSubmodules,
		ActiveFeatures:   liveTenant.ActiveFeatures,
	}, passportTTL)
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "Error al firmar pasaporte S2S de destino")
		return
	}

	r.URL.Path = restPath
	r.URL.RawPath = ""
	r.Header.Del(security.HopNonceHeader)
	r.Header.Del(security.HopSigHeader)
	r.Header.Set(security.PassportHeader, freshPassport)
	r.Header.Set(security.S2SKeyHeader, g.cfg.S2SSharedKey)
	entry.proxy.ServeHTTP(w, r)
}

func (g *GatewayServer) handleLogin(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Username string `json:"username"`
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := httpx.Decode(w, r, &body); err != nil {
		httpx.RespondError(w, err)
		return
	}
	user := strings.TrimSpace(body.Username)
	if user == "" {
		user = strings.TrimSpace(body.Email)
	}
	out, err := g.svc.Authenticate(r.Context(), user, body.Password)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	if out.RequiresTOTP {
		challengeTok, cErr := g.issueChallengeToken(out)
		if cErr != nil {
			httpx.Error(w, http.StatusInternalServerError, "No fue posible emitir desafío 2FA")
			return
		}
		httpx.JSON(w, http.StatusOK, map[string]any{
			"ok":                true,
			"plane":             out.Plane,
			"requiresTotp":      true,
			"requiresTotpSetup": out.RequiresTOTPSetup,
			"challengeToken":    challengeTok,
			"totpSetupSecret":   out.TOTPSetupSecret,
			"totpSetupUri":      out.TOTPSetupURI,
			"username":          out.Username,
			"fullName":          out.FullName,
			"platformRole":      out.PlatformRole,
		})
		return
	}
	tok, err := g.issueAuthSession(w, r, out)
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "No fue posible emitir la sesión")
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
		"allowedTenants":      out.AllowedTenants,
		"requireDataReason":   out.RequireDataReason,
		"username":            out.Username,
		"fullName":            out.FullName,
		"isCompanyAdmin":      out.IsCompanyAdmin,
		"isDemo":              out.IsDemo,
		"tenant":              out.Tenant,
		"companyTenant":       out.CompanyTenant,
	})
}

func (g *GatewayServer) handleRegister(w http.ResponseWriter, r *http.Request) {
	var in domain.CreateTenantInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	ten, err := g.svc.RegisterTenant(r.Context(), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	if existingTC, authErr := g.authenticateRequest(r); authErr == nil && existingTC.Role == domain.RoleSuperAdmin {
		httpx.JSON(w, http.StatusCreated, map[string]any{
			"ok":     true,
			"role":   domain.RoleSuperAdmin,
			"tenant": ten,
		})
		return
	}
	fullName := strings.TrimSpace(in.AdminFullName)
	if fullName == "" {
		fullName = "Administrador " + ten.CompanyName
	}
	out := application.AuthOutput{
		Plane:                domain.PlaneTenant,
		Tenant:               ten,
		CompanyTenant:        ten.Clone(),
		UserID:               "usr_" + ten.TenantID,
		Role:                 domain.RoleCliente,
		InternalRole:         "admin_empresa",
		Username:             ten.AdminUsername,
		FullName:             fullName,
		IsCompanyAdmin:       true,
		IsDemo:               ten.IsDemo,
		SessionVersion:       1,
		TenantSessionVersion: ten.SessionVersion,
	}
	tok, err := g.issueAuthSession(w, r, out)
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "No fue posible emitir la sesión")
		return
	}
	httpx.JSON(w, http.StatusCreated, map[string]any{
		"ok":             true,
		"token":          tok,
		"role":           domain.RoleCliente,
		"internalRole":   "admin_empresa",
		"username":       ten.AdminUsername,
		"fullName":       fullName,
		"isCompanyAdmin": true,
		"tenant":         ten,
		"companyTenant":  ten.Clone(),
	})
}

func (g *GatewayServer) handleAdminCreateTenant(w http.ResponseWriter, r *http.Request) {
	tc, err := g.authenticateRequest(r)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	var in domain.CreateTenantInput
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	ten, err := g.svc.ProvisionTenantAsSuperAdmin(r.Context(), tc.Role, in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusCreated, map[string]any{
		"ok":     true,
		"tenant": ten,
	})
}

func (g *GatewayServer) handleLogout(w http.ResponseWriter, r *http.Request) {
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookieName,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		SameSite: http.SameSiteStrictMode,
		Secure:   r.TLS != nil || strings.EqualFold(r.Header.Get("X-Forwarded-Proto"), "https"),
	})
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (g *GatewayServer) handleBootstrap(w http.ResponseWriter, r *http.Request) {
	tc, err := g.authenticateRequest(r)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	out, err := g.svc.Bootstrap(r.Context(), tc)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":            true,
		"plane":         out.Plane,
		"catalog":       out.Catalog,
		"tenant":        out.Tenant,
		"companyTenant": out.CompanyTenant,
		"tenants":       out.Tenants,
		"userRole":      out.UserRole,
		"username":      tc.Username,
		"userProfile":   out.UserProfile,
		"presets":       out.Presets,
		"pricing":       out.Pricing,
		"roleTemplates": out.RoleTemplates,
	})
}

func (g *GatewayServer) handleImpersonate(w http.ResponseWriter, r *http.Request) {
	tc, err := g.authenticateRequest(r)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	var body struct {
		TenantID        string `json:"tenantId"`
		Mode            string `json:"mode"`
		Reason          string `json:"reason"`
		DurationMinutes int    `json:"durationMinutes"`
	}
	if err := httpx.Decode(w, r, &body); err != nil {
		httpx.RespondError(w, err)
		return
	}
	g.finishImpersonate(w, r, tc, body.TenantID, body.Mode, body.Reason, body.DurationMinutes)
}
