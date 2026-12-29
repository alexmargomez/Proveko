package httpadapter

import (
	"github.com/go-chi/chi/v5"
	"ms-core/internal/domain"
	"ms-core/internal/platform/authguard"
	"ms-core/internal/platform/httpx"
	"net/http"
)

func (g *GatewayServer) handleInternalDeleteTenantUser(w http.ResponseWriter, r *http.Request) {
	tID := chi.URLParam(r, "tenantId")
	uID := chi.URLParam(r, "userId")
	if err := g.svc.DeleteCompanyUser(r.Context(), authguard.TenantContext{Role: domain.RoleSuperAdmin}, tID, uID); err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (g *GatewayServer) handleInternalChangeOwnPlatformPassword(w http.ResponseWriter, r *http.Request) {
	uID := chi.URLParam(r, "userId")
	var body struct {
		CurrentPassword string `json:"currentPassword"`
		NewPassword     string `json:"newPassword"`
	}
	if err := httpx.Decode(w, r, &body); err != nil {
		httpx.RespondError(w, err)
		return
	}
	if err := g.svc.ChangeOwnPlatformPassword(r.Context(), uID, body.CurrentPassword, body.NewPassword); err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"ok": true})
}
