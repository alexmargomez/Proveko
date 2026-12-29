package httpadapter

import (
	"github.com/go-chi/chi/v5"
	"ms-facturacion/internal/domain"
	"ms-facturacion/internal/platform/httpx"
	"net/http"
	"strings"
)

func (h *Handler) handleConfirmInvoice(w http.ResponseWriter, r *http.Request) {
	id := strings.TrimSpace(chi.URLParam(r, "id"))
	var dto confirmInvoiceDTO
	_ = decodeOptional(w, r, &dto)

	res, err := h.app.ConfirmInvoice(r.Context(), id, dto.RenderPrint)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}

	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":        true,
		"invoice":   res.Invoice,
		"printHtml": res.PrintHTML,
	})
}

type dianSendDTO struct {
	DocumentKind string `json:"documentKind"`
	DocumentID   string `json:"documentId"`
}

func (h *Handler) handleDianSend(w http.ResponseWriter, r *http.Request) {
	var dto dianSendDTO
	if err := httpx.Decode(w, r, &dto); err != nil {
		httpx.RespondError(w, err)
		return
	}

	res, err := h.app.SendToDian(r.Context(), domain.DianSendInput{
		DocumentKind: dto.DocumentKind,
		DocumentID:   dto.DocumentID,
	})
	if err != nil {
		httpx.RespondError(w, err)
		return
	}

	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":             true,
		"transmission":   res.Transmission,
		"invoice":        res.Invoice,
		"adjustmentNote": res.AdjustmentNote,
	})
}

type dianRespondDTO struct {
	DocumentKind     string `json:"documentKind"`
	DocumentID       string `json:"documentId"`
	Outcome          string `json:"outcome"`
	RejectionCode    string `json:"rejectionCode"`
	RejectionMessage string `json:"rejectionMessage"`
}

func (h *Handler) handleDianRespond(w http.ResponseWriter, r *http.Request) {
	var dto dianRespondDTO
	if err := httpx.Decode(w, r, &dto); err != nil {
		httpx.RespondError(w, err)
		return
	}

	res, err := h.app.RespondDian(r.Context(), domain.DianRespondInput{
		DocumentKind:     dto.DocumentKind,
		DocumentID:       dto.DocumentID,
		Outcome:          dto.Outcome,
		RejectionCode:    dto.RejectionCode,
		RejectionMessage: dto.RejectionMessage,
	})
	if err != nil {
		httpx.RespondError(w, err)
		return
	}

	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":             true,
		"transmission":   res.Transmission,
		"invoice":        res.Invoice,
		"adjustmentNote": res.AdjustmentNote,
	})
}

type adjustmentNoteDTO struct {
	SaveMode          string           `json:"saveMode"`
	NoteKind          string           `json:"noteKind"`
	InvoiceID         string           `json:"invoiceId"`
	CustomerName      string           `json:"customerName"`
	CustomerNIT       string           `json:"customerNit"`
	ReasonCode        string           `json:"reasonCode"`
	ReasonDescription string           `json:"reasonDescription"`
	RestockInventory  bool             `json:"restockInventory"`
	Items             []invoiceItemDTO `json:"items"`
}

func (dto adjustmentNoteDTO) toInput() domain.CreateAdjustmentNoteInput {
	items := make([]domain.InvoiceItem, 0, len(dto.Items))
	for _, it := range dto.Items {
		items = append(items, it.toDomain())
	}
	return domain.CreateAdjustmentNoteInput{
		SaveMode:          dto.SaveMode,
		NoteKind:          dto.NoteKind,
		InvoiceID:         dto.InvoiceID,
		CustomerName:      dto.CustomerName,
		CustomerNIT:       dto.CustomerNIT,
		ReasonCode:        dto.ReasonCode,
		ReasonDescription: dto.ReasonDescription,
		RestockInventory:  dto.RestockInventory,
		Items:             items,
	}
}

func (h *Handler) handleCreateNote(w http.ResponseWriter, r *http.Request) {
	var dto adjustmentNoteDTO
	if err := httpx.Decode(w, r, &dto); err != nil {
		httpx.RespondError(w, err)
		return
	}

	note, err := h.app.CreateAdjustmentNote(r.Context(), dto.toInput())
	if err != nil {
		httpx.RespondError(w, err)
		return
	}

	httpx.JSON(w, http.StatusCreated, map[string]any{
		"ok":             true,
		"adjustmentNote": note,
	})
}

func (h *Handler) handleUpdateNote(w http.ResponseWriter, r *http.Request) {
	id := strings.TrimSpace(chi.URLParam(r, "id"))
	var dto adjustmentNoteDTO
	if err := httpx.Decode(w, r, &dto); err != nil {
		httpx.RespondError(w, err)
		return
	}

	note, err := h.app.UpdateAdjustmentNote(r.Context(), id, dto.toInput())
	if err != nil {
		httpx.RespondError(w, err)
		return
	}

	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":             true,
		"adjustmentNote": note,
	})
}

func (h *Handler) handleConfirmNote(w http.ResponseWriter, r *http.Request) {
	id := strings.TrimSpace(chi.URLParam(r, "id"))
	var dummy map[string]any
	_ = decodeOptional(w, r, &dummy)

	note, err := h.app.ConfirmAdjustmentNote(r.Context(), id)
	if err != nil {
		httpx.RespondError(w, err)
		return
	}

	httpx.JSON(w, http.StatusOK, map[string]any{
		"ok":             true,
		"adjustmentNote": note,
	})
}

type createQuoteDTO struct {
	CustomerID   string           `json:"customerId"`
	CustomerName string           `json:"customerName"`
	CustomerNIT  string           `json:"customerNit"`
	ValidUntil   string           `json:"validUntil"`
	Notes        string           `json:"notes"`
	Items        []invoiceItemDTO `json:"items"`
}

func (h *Handler) handleCreateQuote(w http.ResponseWriter, r *http.Request) {
	var dto createQuoteDTO
	if err := httpx.Decode(w, r, &dto); err != nil {
		httpx.RespondError(w, err)
		return
	}

	items := make([]domain.InvoiceItem, 0, len(dto.Items))
	for _, it := range dto.Items {
		items = append(items, it.toDomain())
	}

	quote, err := h.app.CreateQuote(r.Context(), domain.CreateQuoteInput{
		CustomerID:   dto.CustomerID,
		CustomerName: dto.CustomerName,
		CustomerNIT:  dto.CustomerNIT,
		ValidUntil:   dto.ValidUntil,
		Notes:        dto.Notes,
		Items:        items,
	})
	if err != nil {
		httpx.RespondError(w, err)
		return
	}

	httpx.JSON(w, http.StatusCreated, map[string]any{
		"ok":    true,
		"quote": quote,
	})
}
