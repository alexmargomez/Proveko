package httpadapter

import (
	"net/http"

	"ms-facturacion/internal/domain"
	"ms-facturacion/internal/platform/authguard"
	"ms-facturacion/internal/platform/httpx"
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

func (h *Handler) handleQuickCreateCustomer(w http.ResponseWriter, r *http.Request) {
	if h.lookups == nil {
		httpx.Error(w, http.StatusBadGateway, "Integración S2S con clientes no disponible")
		return
	}
	var payload map[string]any
	if err := httpx.Decode(w, r, &payload); err != nil {
		httpx.RespondError(w, err)
		return
	}
	resp, err := h.lookups.QuickCreateCustomer(r.Context(), payload)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusCreated, resp)
}

func (h *Handler) handleQuickCreateVehicle(w http.ResponseWriter, r *http.Request) {
	if h.lookups == nil {
		httpx.Error(w, http.StatusBadGateway, "Integración S2S con taller no disponible")
		return
	}
	var payload map[string]any
	if err := httpx.Decode(w, r, &payload); err != nil {
		httpx.RespondError(w, err)
		return
	}
	resp, err := h.lookups.QuickCreateVehicle(r.Context(), payload)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}
	httpx.JSON(w, http.StatusCreated, resp)
}
