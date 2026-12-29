package httpadapter

import (
	"encoding/json"
	"github.com/go-chi/chi/v5"
	"ms-admin/internal/domain"
	"ms-admin/internal/platform/httpx"
	"net/http"
	"strconv"
	"strings"
)

func (h *Handler) handleDeleteRole(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	roleKey := chi.URLParam(r, "roleKey")
	if err := h.svc.RequirePermission(actor, "plataforma.roles_gestionar"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "DELETE", "/api/v1/core/internal-admin/platform/roles/"+roleKey, nil)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "plataforma.rol_eliminar", "platform_role", roleKey, "", "", nil, nil, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleListStaffUsers(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	if err := h.svc.RequirePermission(actor, "plataforma.usuarios_ver"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	h.proxyToCore(w, r, "GET", "/api/v1/core/internal-admin/platform/users", nil)
}

func (h *Handler) handleCreateStaffUser(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	if err := h.svc.RequirePermission(actor, "plataforma.usuarios_gestionar"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	var body map[string]any
	if err := decodeMap(w, r, &body); err != nil {
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "POST", "/api/v1/core/internal-admin/platform/users", body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "plataforma.usuario_crear", "platform_user", nestedString(payload, "user", "userId"), "", "", nil, map[string]any{
			"email":   body["email"],
			"roleKey": body["roleKey"],
		}, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleUpdateStaffUser(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	uID := chi.URLParam(r, "userId")
	if err := h.svc.RequirePermission(actor, "plataforma.usuarios_gestionar"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	var body map[string]any
	if err := decodeMap(w, r, &body); err != nil {
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "PUT", "/api/v1/core/internal-admin/platform/users/"+uID, body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "plataforma.usuario_editar", "platform_user", uID, "", "", nil, map[string]any{
			"roleKey":     body["roleKey"],
			"status":      body["status"],
			"mfaRequired": body["mfaRequired"],
		}, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleRevokeStaffUserSessions(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	uID := chi.URLParam(r, "userId")
	if err := h.svc.RequirePermission(actor, "plataforma.usuarios_gestionar"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "POST", "/api/v1/core/internal-admin/platform/users/"+uID+"/revoke-sessions", nil)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "plataforma.usuario_revocar_sesiones", "platform_user", uID, "", "", nil, payload, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleSetupStaffUserTOTP(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	uID := chi.URLParam(r, "userId")
	if actor.UserID != uID {
		if err := h.svc.RequirePermission(actor, "plataforma.usuarios_gestionar"); err != nil {
			httpx.RespondError(w, err)
			return
		}
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "POST", "/api/v1/core/internal-admin/platform/users/"+uID+"/totp/setup", nil)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "plataforma.totp_activar", "platform_user", uID, "", "", nil, map[string]any{"mfaEnabled": true}, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleDisableStaffUserTOTP(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	uID := chi.URLParam(r, "userId")
	if err := h.svc.RequirePermission(actor, "plataforma.usuarios_gestionar"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "DELETE", "/api/v1/core/internal-admin/platform/users/"+uID+"/totp", nil)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "plataforma.totp_desactivar", "platform_user", uID, "", "", nil, map[string]any{"mfaEnabled": false}, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleListAudit(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	limit, _ := strconv.Atoi(q.Get("limit"))
	logs, err := h.svc.ListAudit(r.Context(), actorFrom(r), domain.AuditFilter{
		TenantID:   q.Get("tenantId"),
		ActorEmail: q.Get("actor"),
		Action:     q.Get("action"),
		Limit:      limit,
	})
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "logs": logs})
}

func (h *Handler) handleExportAuditCSV(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	csvBytes, err := h.svc.ExportAuditCSV(r.Context(), actorFrom(r), domain.AuditFilter{
		TenantID:   q.Get("tenantId"),
		ActorEmail: q.Get("actor"),
		Action:     q.Get("action"),
	})
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	w.Header().Set("Content-Type", "text/csv; charset=utf-8")
	w.Header().Set("Content-Disposition", `attachment; filename="auditoria_plataforma.csv"`)
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(csvBytes)
}

func (h *Handler) proxyToCore(w http.ResponseWriter, r *http.Request, method, path string, body any) {
	status, payload, err := h.svc.ForwardCore(r.Context(), method, path, body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	httpx.JSON(w, status, payload)
}

func decodeMap(w http.ResponseWriter, r *http.Request, dst *map[string]any) error {
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 2<<20)).Decode(dst); err != nil {
		httpx.Error(w, http.StatusBadRequest, "Cuerpo JSON inválido")
		return err
	}
	if *dst == nil {
		*dst = map[string]any{}
	}
	return nil
}

func strFromMap(m map[string]any, key string) string {
	s, _ := m[key].(string)
	return strings.TrimSpace(s)
}

func nestedString(m map[string]any, outer, inner string) string {
	sub, ok := m[outer].(map[string]any)
	if !ok {
		return ""
	}
	s, _ := sub[inner].(string)
	return s
}

func (h *Handler) handleUpdateTenantBilling(w http.ResponseWriter, r *http.Request) {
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
	status, payload, err := h.svc.ForwardCore(r.Context(), "PUT", "/api/v1/core/internal-admin/tenants/"+tID+"/billing", body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "empresas.editar_facturacion", "tenant", tID, tID, "", nil, body, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleDeleteTenantUser(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	tID := chi.URLParam(r, "tenantId")
	uID := chi.URLParam(r, "userId")
	if err := h.svc.RequirePermission(actor, "usuarios_cliente.editar"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	if err := h.svc.RequireTenantScope(actor, tID); err != nil {
		httpx.RespondError(w, err)
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "DELETE", "/api/v1/core/internal-admin/tenants/"+tID+"/users/"+uID, nil)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "usuarios_cliente.eliminar", "tenant_user", uID, tID, "", nil, nil, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleListAllExports(w http.ResponseWriter, r *http.Request) {
	jobs, err := h.svc.ListExportJobs(r.Context(), actorFrom(r), "")
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "jobs": jobs})
}

func (h *Handler) handleGetMyAccount(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	if actor.Plane != "platform" && actor.Role != "superadmin" {
		httpx.Error(w, http.StatusForbidden, "Sesión de plataforma requerida")
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "GET", "/api/v1/core/internal-admin/platform/users", nil)
	if err != nil || status >= 400 {
		httpx.JSON(w, http.StatusOK, map[string]any{
			"ok": true,
			"me": map[string]any{
				"userId":            actor.UserID,
				"email":             actor.Email,
				"roleKey":           actor.PlatformRole,
				"permissions":       actor.PlatformPermissions,
				"requireDataReason": actor.RequireDataReason,
			},
		})
		return
	}
	var myRecord map[string]any
	if list, ok := payload["users"].([]any); ok {
		for _, raw := range list {
			if m, ok := raw.(map[string]any); ok {
				if m["userId"] == actor.UserID || strings.EqualFold(strFromMap(m, "email"), actor.Email) {
					myRecord = m
					break
				}
			}
		}
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":                true,
		"me":                myRecord,
		"permissions":       actor.PlatformPermissions,
		"requireDataReason": actor.RequireDataReason,
	})
}

func (h *Handler) handleSetupMyTOTP(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	if strings.TrimSpace(actor.UserID) == "" {
		httpx.Error(w, http.StatusBadRequest, "Identificador de operador no disponible")
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "POST", "/api/v1/core/internal-admin/platform/users/"+actor.UserID+"/totp/setup", nil)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "plataforma.mi_totp_activar", "platform_user", actor.UserID, "", "", nil, map[string]any{"mfaEnabled": true}, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleDisableMyTOTP(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	if strings.TrimSpace(actor.UserID) == "" {
		httpx.Error(w, http.StatusBadRequest, "Identificador de operador no disponible")
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "DELETE", "/api/v1/core/internal-admin/platform/users/"+actor.UserID+"/totp", nil)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "plataforma.mi_totp_desactivar", "platform_user", actor.UserID, "", "", nil, map[string]any{"mfaEnabled": false}, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleChangeMyPassword(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	if strings.TrimSpace(actor.UserID) == "" {
		httpx.Error(w, http.StatusBadRequest, "Identificador de operador no disponible")
		return
	}
	var body map[string]any
	if err := decodeMap(w, r, &body); err != nil {
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "PUT", "/api/v1/core/internal-admin/platform/users/"+actor.UserID+"/self-password", body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "plataforma.mi_clave_cambiar", "platform_user", actor.UserID, "", "", nil, map[string]any{"passwordChanged": true}, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}
