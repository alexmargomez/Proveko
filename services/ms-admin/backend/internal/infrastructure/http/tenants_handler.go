package httpadapter

import (
	"encoding/json"
	"fmt"
	"github.com/go-chi/chi/v5"
	"ms-admin/internal/domain"
	"ms-admin/internal/platform/httpx"
	"net/http"
	"strconv"
)

func (h *Handler) handleUpdateTenantMetadata(w http.ResponseWriter, r *http.Request) {
	var in domain.TenantMetadata
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	meta, err := h.svc.UpdateTenantMetadata(r.Context(), actorFrom(r), chi.URLParam(r, "tenantId"), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "metadata": meta})
}

func (h *Handler) handleListTenantUsers(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	tID := chi.URLParam(r, "tenantId")
	if err := h.svc.RequirePermission(actor, "usuarios_cliente.ver"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	if err := h.svc.RequireTenantScope(actor, tID); err != nil {
		httpx.RespondError(w, err)
		return
	}
	h.proxyToCore(w, r, "GET", "/api/v1/core/internal-admin/tenants/"+tID+"/users", nil)
}

func (h *Handler) handleCreateTenantUser(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	tID := chi.URLParam(r, "tenantId")
	if err := h.svc.RequirePermission(actor, "usuarios_cliente.crear"); err != nil {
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
	status, payload, err := h.svc.ForwardCore(r.Context(), "POST", "/api/v1/core/internal-admin/tenants/"+tID+"/users", body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "usuarios_cliente.crear", "tenant_user", nestedString(payload, "user", "userId"), tID, "", nil, map[string]any{
			"username":     body["username"],
			"internalRole": body["internalRole"],
		}, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleUpdateTenantUser(w http.ResponseWriter, r *http.Request) {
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
	var body map[string]any
	if err := decodeMap(w, r, &body); err != nil {
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "PUT", "/api/v1/core/internal-admin/tenants/"+tID+"/users/"+uID, body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "usuarios_cliente.editar", "tenant_user", uID, tID, "", nil, map[string]any{
			"status":       body["status"],
			"internalRole": body["internalRole"],
		}, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleResetTenantUserPassword(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	tID := chi.URLParam(r, "tenantId")
	uID := chi.URLParam(r, "userId")
	if err := h.svc.RequirePermission(actor, "usuarios_cliente.reset_password"); err != nil {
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
	status, payload, err := h.svc.ForwardCore(r.Context(), "POST", "/api/v1/core/internal-admin/tenants/"+tID+"/users/"+uID+"/reset-password", body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "usuarios_cliente.reset_password", "tenant_user", uID, tID, strFromMap(body, "reason"), nil, map[string]any{"passwordReset": true}, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleRevokeTenantUserSessions(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	tID := chi.URLParam(r, "tenantId")
	uID := chi.URLParam(r, "userId")
	if err := h.svc.RequirePermission(actor, "usuarios_cliente.revocar_sesiones"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	if err := h.svc.RequireTenantScope(actor, tID); err != nil {
		httpx.RespondError(w, err)
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "POST", "/api/v1/core/internal-admin/tenants/"+tID+"/users/"+uID+"/revoke-sessions", nil)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "usuarios_cliente.revocar_sesiones", "tenant_user", uID, tID, "", nil, payload, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleCreateExport(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	tID := chi.URLParam(r, "tenantId")
	var body struct {
		Reason string `json:"reason"`
	}
	_ = json.NewDecoder(r.Body).Decode(&body)
	job, err := h.svc.GenerateTenantCSVExport(r.Context(), actor, tID, body.Reason)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusCreated, map[string]any{
		"ok":          true,
		"job":         job,
		"downloadUrl": "/api/v1/admin/exports/" + job.JobID + "/download",
	})
}

func (h *Handler) handleListExports(w http.ResponseWriter, r *http.Request) {
	jobs, err := h.svc.ListExportJobs(r.Context(), actorFrom(r), chi.URLParam(r, "tenantId"))
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "jobs": jobs})
}

func (h *Handler) handleDownloadExport(w http.ResponseWriter, r *http.Request) {
	job, err := h.svc.GetExportJob(r.Context(), actorFrom(r), chi.URLParam(r, "jobId"))
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	filename := fmt.Sprintf("export_%s_%s.zip", job.TenantID, job.JobID)
	w.Header().Set("Content-Type", "application/zip")
	w.Header().Set("Content-Disposition", fmt.Sprintf(`attachment; filename="%s"`, filename))
	w.Header().Set("Content-Length", strconv.Itoa(len(job.ZipBytes)))
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(job.ZipBytes)
}

func (h *Handler) handleGetCatalog(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	if err := h.svc.RequirePermission(actor, "catalogo.ver"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	h.proxyToCore(w, r, "GET", "/api/v1/core/internal-admin/catalog", nil)
}

func (h *Handler) handleSaveCatalogOverrides(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	if !actor.HasPermission("catalogo.editar_visibilidad") && !actor.HasPermission("catalogo.editar_precios") {
		httpx.Error(w, http.StatusForbidden, "Tu rol no tiene permiso para modificar el catálogo comercial")
		return
	}
	var body map[string]any
	if err := decodeMap(w, r, &body); err != nil {
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "PUT", "/api/v1/core/internal-admin/catalog-overrides", body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "catalogo.editar_overrides", "catalog", "global", "", "", nil, body, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleListFeatureFlags(w http.ResponseWriter, r *http.Request) {
	flags, err := h.svc.ListFeatureFlags(r.Context(), actorFrom(r))
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "flags": flags})
}

func (h *Handler) handleUpsertFeatureFlag(w http.ResponseWriter, r *http.Request) {
	var in domain.FeatureFlag
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	flag, err := h.svc.UpsertFeatureFlag(r.Context(), actorFrom(r), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "flag": flag})
}

func (h *Handler) handleDeleteFeatureFlag(w http.ResponseWriter, r *http.Request) {
	if err := h.svc.DeleteFeatureFlag(r.Context(), actorFrom(r), chi.URLParam(r, "flagKey")); err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (h *Handler) handleListAnnouncements(w http.ResponseWriter, r *http.Request) {
	list, err := h.svc.ListAnnouncements(r.Context(), actorFrom(r))
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "announcements": list})
}

func (h *Handler) handleCreateAnnouncement(w http.ResponseWriter, r *http.Request) {
	var in domain.Announcement
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	ann, err := h.svc.CreateAnnouncement(r.Context(), actorFrom(r), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusCreated, map[string]any{"ok": true, "announcement": ann})
}

func (h *Handler) handleUpdateAnnouncement(w http.ResponseWriter, r *http.Request) {
	var in domain.Announcement
	if err := httpx.Decode(w, r, &in); err != nil {
		httpx.RespondError(w, err)
		return
	}
	ann, err := h.svc.UpdateAnnouncement(r.Context(), actorFrom(r), chi.URLParam(r, "announcementId"), in)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true, "announcement": ann})
}

func (h *Handler) handleDeleteAnnouncement(w http.ResponseWriter, r *http.Request) {
	if err := h.svc.DeleteAnnouncement(r.Context(), actorFrom(r), chi.URLParam(r, "announcementId")); err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (h *Handler) handleListPermissions(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	if !actor.HasPermission("plataforma.roles_gestionar") && !actor.HasPermission("plataforma.usuarios_ver") {
		httpx.Error(w, http.StatusForbidden, "Permiso insuficiente para ver catálogo de permisos")
		return
	}
	h.proxyToCore(w, r, "GET", "/api/v1/core/internal-admin/platform/permissions", nil)
}

func (h *Handler) handleListRoles(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	if !actor.HasPermission("plataforma.roles_gestionar") && !actor.HasPermission("plataforma.usuarios_ver") {
		httpx.Error(w, http.StatusForbidden, "Permiso insuficiente para consultar roles de plataforma")
		return
	}
	h.proxyToCore(w, r, "GET", "/api/v1/core/internal-admin/platform/roles", nil)
}

func (h *Handler) handleCreateRole(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	if err := h.svc.RequirePermission(actor, "plataforma.roles_gestionar"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	var body map[string]any
	if err := decodeMap(w, r, &body); err != nil {
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "POST", "/api/v1/core/internal-admin/platform/roles", body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "plataforma.rol_crear", "platform_role", strFromMap(body, "roleKey"), "", "", nil, body, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}

func (h *Handler) handleUpdateRole(w http.ResponseWriter, r *http.Request) {
	actor := actorFrom(r)
	roleKey := chi.URLParam(r, "roleKey")
	if err := h.svc.RequirePermission(actor, "plataforma.roles_gestionar"); err != nil {
		httpx.RespondError(w, err)
		return
	}
	var body map[string]any
	if err := decodeMap(w, r, &body); err != nil {
		return
	}
	status, payload, err := h.svc.ForwardCore(r.Context(), "PUT", "/api/v1/core/internal-admin/platform/roles/"+roleKey, body)
	if err != nil {
		httpx.Error(w, http.StatusBadGateway, err.Error())
		return
	}
	if status < 400 {
		h.svc.Audit(r.Context(), actor, "plataforma.rol_editar", "platform_role", roleKey, "", "", nil, body, "SUCCESS")
	}
	httpx.JSON(w, status, payload)
}
