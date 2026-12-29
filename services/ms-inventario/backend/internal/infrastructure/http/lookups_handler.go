package httpadapter

import (
	"net/http"

	"ms-inventario/internal/domain"
	"ms-inventario/internal/platform/authguard"
	"ms-inventario/internal/platform/httpx"
)

func (h *Handler) SetLookupsPort(port domain.LookupsPort) {
	h.lookups = port
}

func (h *Handler) handleLookups(w http.ResponseWriter, r *http.Request) {
	if h.lookups == nil {
		httpx.JSON(w, http.StatusOK, map[string]any{"ok": true})
		return
	}
	tc := authguard.FromContext(r.Context())
	data, err := h.lookups.FetchLookups(r.Context(), tc.ActiveServices)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusOK, data)
}
