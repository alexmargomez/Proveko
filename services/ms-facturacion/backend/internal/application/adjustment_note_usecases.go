package application

import (
	"context"
	"fmt"
	"ms-facturacion/internal/domain"
	"ms-facturacion/internal/platform/apperr"
	"strings"
	"time"
)

func (s *Service) SendToDian(ctx context.Context, in domain.DianSendInput) (domain.DianActionResult, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.DianActionResult{}, err
	}
	if err := domain.CheckModule(ctx, "facturacion_dian"); err != nil {
		return domain.DianActionResult{}, err
	}

	docKind, err := normalizeDianDocKind(in.DocumentKind)
	if err != nil {
		return domain.DianActionResult{}, err
	}
	docID := strings.TrimSpace(in.DocumentID)
	if docID == "" {
		return domain.DianActionResult{}, apperr.Validation("El identificador del documento es obligatorio")
	}

	var refCUFE string
	if docKind == domain.DocKindInvoice {
		inv, err := s.repo.GetInvoiceByID(ctx, tc.TenantID, docID)
		if err != nil {
			return domain.DianActionResult{}, err
		}
		if inv == nil {
			return domain.DianActionResult{}, apperr.NotFound("La factura " + docID + " no existe")
		}
		if inv.DocStatus != domain.DocStatusConfirmada {
			return domain.DianActionResult{}, apperr.Validation("Solo se pueden enviar a la DIAN facturas en estado CONFIRMADA")
		}
		if inv.DianStage == domain.DianStageAceptada {
			return domain.DianActionResult{}, apperr.Conflict("La factura ya fue aceptada por la DIAN")
		}
		if inv.DianStage == domain.DianStageEnviada {
			return domain.DianActionResult{}, apperr.Conflict("La factura ya fue enviada a la DIAN y espera respuesta")
		}
	} else {
		note, err := s.repo.GetAdjustmentNoteByID(ctx, tc.TenantID, docID)
		if err != nil {
			return domain.DianActionResult{}, err
		}
		if note == nil {
			return domain.DianActionResult{}, apperr.NotFound("La nota " + docID + " no existe")
		}
		expectedKind := domain.DocumentKindForNoteKind(note.NoteKind)
		if expectedKind != docKind {
			docKind = expectedKind
		}
		if note.DocStatus != domain.DocStatusConfirmada {
			return domain.DianActionResult{}, apperr.Validation("Solo se pueden enviar a la DIAN notas en estado CONFIRMADA")
		}
		if note.DianStage == domain.DianStageAceptada {
			return domain.DianActionResult{}, apperr.Conflict("La nota ya fue aceptada por la DIAN")
		}
		if note.DianStage == domain.DianStageEnviada {
			return domain.DianActionResult{}, apperr.Conflict("La nota ya fue enviada a la DIAN y espera respuesta")
		}
		refCUFE = note.ReferencedCUFE
	}

	prevTx, err := s.repo.GetDianTransmission(ctx, tc.TenantID, docKind, docID)
	if err != nil {
		return domain.DianActionResult{}, err
	}
	attempts := 1
	if prevTx != nil {
		attempts = prevTx.Attempts + 1
		if refCUFE == "" {
			refCUFE = prevTx.ReferencedCUFE
		}
	}

	sentAt := time.Now().Format("2006-01-02 15:04:05")
	trackID := fmt.Sprintf("TRK-%s-%02d", strings.ReplaceAll(docID, "-", ""), attempts)

	dt := domain.DianTransmission{
		DocumentKind:     docKind,
		DocumentID:       docID,
		DianStage:        domain.DianStageEnviada,
		CUFEOrCUDE:       "",
		ReferencedCUFE:   refCUFE,
		TrackID:          trackID,
		Environment:      "PRODUCCION",
		SentAt:           sentAt,
		RespondedAt:      "",
		RejectionCode:    "",
		RejectionMessage: "",
		Attempts:         attempts,
	}

	if err := s.repo.UpsertDianTransmission(ctx, tc.TenantID, dt); err != nil {
		return domain.DianActionResult{}, err
	}

	if docKind == domain.DocKindInvoice {
		inv, _ := s.repo.GetInvoiceByID(ctx, tc.TenantID, docID)
		if inv != nil {
			inv.CUFE = ""
			inv.DianStatus = domain.DianStatusEnviada
			_ = s.repo.SaveInvoice(ctx, tc.TenantID, *inv, "")
			inv, _ = s.repo.GetInvoiceByID(ctx, tc.TenantID, docID)
		}
		return domain.DianActionResult{
			Transmission: dt,
			Invoice:      inv,
		}, nil
	}

	note, _ := s.repo.GetAdjustmentNoteByID(ctx, tc.TenantID, docID)
	return domain.DianActionResult{
		Transmission:   dt,
		AdjustmentNote: note,
	}, nil
}

func (s *Service) RespondDian(ctx context.Context, in domain.DianRespondInput) (domain.DianActionResult, error) {
	tc, err := requireTenant(ctx)
	if err != nil {
		return domain.DianActionResult{}, err
	}
	if err := domain.CheckModule(ctx, "facturacion_dian"); err != nil {
		return domain.DianActionResult{}, err
	}

	docKind, err := normalizeDianDocKind(in.DocumentKind)
	if err != nil {
		return domain.DianActionResult{}, err
	}
	docID := strings.TrimSpace(in.DocumentID)
	if docID == "" {
		return domain.DianActionResult{}, apperr.Validation("El identificador del documento es obligatorio")
	}

	dt, err := s.repo.GetDianTransmission(ctx, tc.TenantID, docKind, docID)
	if err != nil {
		return domain.DianActionResult{}, err
	}
	if dt == nil || dt.DianStage != domain.DianStageEnviada {
		return domain.DianActionResult{}, apperr.Validation("El documento debe encontrarse en etapa ENVIADA antes de recibir respuesta DIAN")
	}

	outcome := strings.ToUpper(strings.TrimSpace(in.Outcome))
	if outcome == "ACEPTADA" {
		outcome = "ACCEPTED"
	} else if outcome == "RECHAZADA" {
		outcome = "REJECTED"
	}
	if outcome != "ACCEPTED" && outcome != "REJECTED" {
		return domain.DianActionResult{}, apperr.Validation("El resultado DIAN debe ser ACCEPTED o REJECTED")
	}

	respondedAt := time.Now().Format("2006-01-02 15:04:05")

	if outcome == "ACCEPTED" {
		if docKind == domain.DocKindInvoice {
			inv, err := s.repo.GetInvoiceByID(ctx, tc.TenantID, docID)
			if err != nil {
				return domain.DianActionResult{}, err
			}
			if inv == nil {
				return domain.DianActionResult{}, apperr.NotFound("La factura " + docID + " no existe")
			}
			cufe := domain.DeterministicCUFE(
				inv.ID,
				inv.IssueDate,
				inv.Subtotal,
				inv.DiscountTotal,
				inv.TaxTotal,
				inv.Total,
				inv.CustomerNIT,
			)
			dt.DianStage = domain.DianStageAceptada
			dt.CUFEOrCUDE = cufe
			dt.RespondedAt = respondedAt
			dt.RejectionCode = ""
			dt.RejectionMessage = ""
			if err := s.repo.UpsertDianTransmission(ctx, tc.TenantID, *dt); err != nil {
				return domain.DianActionResult{}, err
			}
			inv.CUFE = cufe
			inv.DianStatus = domain.DianStatusAceptada
			_ = s.repo.SaveInvoice(ctx, tc.TenantID, *inv, "")
			inv, _ = s.repo.GetInvoiceByID(ctx, tc.TenantID, docID)
			return domain.DianActionResult{
				Transmission: *dt,
				Invoice:      inv,
			}, nil
		}

		note, err := s.repo.GetAdjustmentNoteByID(ctx, tc.TenantID, docID)
		if err != nil {
			return domain.DianActionResult{}, err
		}
		if note == nil {
			return domain.DianActionResult{}, apperr.NotFound("La nota " + docID + " no existe")
		}
		cude := domain.DeterministicCUDE(
			note.ID,
			note.IssueDate,
			note.InvoiceID,
			note.ReferencedCUFE,
			note.Subtotal,
			note.TaxTotal,
			note.Total,
			note.CustomerNIT,
		)
		dt.DianStage = domain.DianStageAceptada
		dt.CUFEOrCUDE = cude
		dt.RespondedAt = respondedAt
		dt.RejectionCode = ""
		dt.RejectionMessage = ""
		if err := s.repo.UpsertDianTransmission(ctx, tc.TenantID, *dt); err != nil {
			return domain.DianActionResult{}, err
		}
		note, _ = s.repo.GetAdjustmentNoteByID(ctx, tc.TenantID, docID)
		return domain.DianActionResult{
			Transmission:   *dt,
			AdjustmentNote: note,
		}, nil
	}

	rejCode := strings.TrimSpace(in.RejectionCode)
	if rejCode == "" {
		rejCode = "DIAN-RUT-04"
	}
	rejMsg := strings.TrimSpace(in.RejectionMessage)
	if rejMsg == "" {
		rejMsg = "Inconsistencia en datos tributarios o NIT del adquiriente"
	}

	dt.DianStage = domain.DianStageRechazada
	dt.CUFEOrCUDE = ""
	dt.RespondedAt = respondedAt
	dt.RejectionCode = rejCode
	dt.RejectionMessage = rejMsg
	if err := s.repo.UpsertDianTransmission(ctx, tc.TenantID, *dt); err != nil {
		return domain.DianActionResult{}, err
	}

	if docKind == domain.DocKindInvoice {
		inv, _ := s.repo.GetInvoiceByID(ctx, tc.TenantID, docID)
		if inv != nil {
			inv.CUFE = ""
			inv.DianStatus = domain.DianStatusRechazada
			_ = s.repo.SaveInvoice(ctx, tc.TenantID, *inv, "")
			inv, _ = s.repo.GetInvoiceByID(ctx, tc.TenantID, docID)
		}
		return domain.DianActionResult{
			Transmission: *dt,
			Invoice:      inv,
		}, nil
	}

	note, _ := s.repo.GetAdjustmentNoteByID(ctx, tc.TenantID, docID)
	return domain.DianActionResult{
		Transmission:   *dt,
		AdjustmentNote: note,
	}, nil
}

func normalizeNoteKind(raw string) (string, error) {
	k := strings.ToUpper(strings.TrimSpace(raw))
	switch k {
	case "", domain.NoteKindCredit, domain.DocKindCreditNote, "NC":
		return domain.NoteKindCredit, nil
	case domain.NoteKindDebit, domain.DocKindDebitNote, "ND":
		return domain.NoteKindDebit, nil
	default:
		return "", apperr.Validation("El tipo de nota debe ser CREDIT o DEBIT")
	}
}
