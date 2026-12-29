package domain

import (
	"strings"
	"time"
)

func DefaultSeedData(now time.Time) ([]Invoice, []Quote) {
	d1 := now.Add(-40 * time.Minute).Format("2006-01-02 15:04")
	d2 := now.Add(-3 * time.Hour).Format("2006-01-02 15:04")
	d3 := now.Add(-18 * time.Minute).Format("2006-01-02 15:04")
	d4 := now.Add(-8 * time.Minute).Format("2006-01-02 15:04")
	qd := now.Add(-2 * time.Hour).Format("2006-01-02 15:04")
	validUntil := now.AddDate(0, 0, 15).Format("2006-01-02")
	dueDate := now.AddDate(0, 0, 30).Format("2006-01-02")

	inv1 := Invoice{
		ID:            "FEVP-9012",
		Number:        "FEVP-9012",
		InvoiceType:   InvoiceTypeTaller,
		DocStatus:     DocStatusConfirmada,
		IssueDate:     d1,
		Date:          d1,
		CustomerID:    "cli-101",
		CustomerName:  "Inversiones Andinas S.A.S.",
		CustomerNIT:   "901.245.880-1",
		VehicleID:     "veh-201",
		Plate:         "KLP842",
		MechanicID:    "tec-104",
		MechanicName:  "Especialista Automotriz Planta",
		LayoutVariant: LayoutTaller,
		WorkshopMeta: WorkshopMetadata{
			VehicleBrand: "Toyota Hilux 2.8 4x4",
			CurrentKm:    "68.400 km",
			NextOilKm:    "73.400 km",
			WorkOrderID:  "OT-704",
		},
		Items: []InvoiceItem{
			{
				ProductID:   "prd-101",
				Code:        "PRD-101",
				Description: "Kit Filtro y Lubricante Sintético 5W-30",
				ItemType:    ItemTypeProducto,
				Quantity:    2,
				UnitPrice:   130000,
				TaxPct:      19,
				Subtotal:    260000,
			},
			{
				ProductID:   "",
				Code:        "SRV-MO",
				Description: "Servicio Especializado de Sincronización y Diagnóstico",
				ItemType:    ItemTypeServicio,
				Quantity:    1,
				UnitPrice:   120000,
				TaxPct:      0,
				Subtotal:    120000,
				WorkerID:    "tec-104",
				WorkerName:  "Especialista Automotriz Planta",
			},
		},
		Subtotal:       380000,
		DiscountTotal:  0,
		TaxTotal:       49400,
		Total:          429400,
		CreditedTotal:  30000,
		PaymentMethod:  "Transferencia / Nequi",
		AmountPaid:     429400,
		PendingBalance: 0,
		Status:         StatusPagada,
		DianStatus:     DianStatusAceptada,
		DianStage:      DianStageAceptada,
		Editable:       false,
		Actor:          "caja@empresa.co",
	}
	inv1.CUFE = DeterministicCUFE(inv1.ID, inv1.IssueDate, inv1.Subtotal, inv1.DiscountTotal, inv1.TaxTotal, inv1.Total, inv1.CustomerNIT)

	inv2 := Invoice{
		ID:               "FEVP-9011",
		Number:           "FEVP-9011",
		InvoiceType:      InvoiceTypeCorporativa,
		DocStatus:        DocStatusConfirmada,
		IssueDate:        d2,
		Date:             d2,
		DueDate:          dueDate,
		PurchaseOrderRef: "OC-2026-441",
		CustomerID:       "cli-102",
		CustomerName:     "Distribuidora del Valle Ltda.",
		CustomerNIT:      "890.312.445-9",
		Items: []InvoiceItem{
			{
				ProductID:   "prd-102",
				Code:        "PRD-102",
				Description: "Batería Sellada Libre Mantenimiento 800 AMP",
				ItemType:    ItemTypeProducto,
				Quantity:    1,
				UnitPrice:   250000,
				TaxPct:      19,
				Subtotal:    250000,
			},
		},
		Subtotal:       250000,
		DiscountTotal:  0,
		TaxTotal:       47500,
		Total:          297500,
		PaymentMethod:  "Crédito / Cartera CxC",
		AmountPaid:     150000,
		PendingBalance: 147500,
		Status:         StatusPendienteCxC,
		DianStatus:     DianStatusAceptada,
		DianStage:      DianStageAceptada,
		Editable:       false,
		Actor:          "caja@empresa.co",
	}
	inv2.CUFE = DeterministicCUFE(inv2.ID, inv2.IssueDate, inv2.Subtotal, inv2.DiscountTotal, inv2.TaxTotal, inv2.Total, inv2.CustomerNIT)

	inv3 := Invoice{
		ID:           "FEVP-9010",
		Number:       "FEVP-9010",
		InvoiceType:  InvoiceTypeMostrador,
		DocStatus:    DocStatusConfirmada,
		IssueDate:    d3,
		Date:         d3,
		CustomerID:   "",
		CustomerName: "Comercializadora El Dorado S.A.S.",
		CustomerNIT:  "900.774.129-4",
		Items: []InvoiceItem{
			{
				ProductID:   "prd-101",
				Code:        "PRD-101",
				Description: "Kit Filtro y Lubricante Sintético 5W-30",
				ItemType:    ItemTypeProducto,
				Quantity:    1,
				UnitPrice:   130000,
				TaxPct:      19,
				Subtotal:    130000,
			},
		},
		Subtotal:       130000,
		DiscountTotal:  0,
		TaxTotal:       24700,
		Total:          154700,
		PaymentMethod:  "Efectivo",
		AmountPaid:     154700,
		PendingBalance: 0,
		Status:         StatusPagada,
		DianStage:      DianStageSinEnviar,
		Editable:       true,
		Notes:          "Lista para transmitir a la DIAN (Paso 1)",
		Actor:          "caja@empresa.co",
	}

	inv4 := Invoice{
		ID:           "BOR-1001",
		Number:       "BOR-1001",
		InvoiceType:  InvoiceTypeMostrador,
		DocStatus:    DocStatusBorrador,
		IssueDate:    d4,
		Date:         d4,
		CustomerID:   "cli-101",
		CustomerName: "Inversiones Andinas S.A.S.",
		CustomerNIT:  "901.245.880-1",
		Items: []InvoiceItem{
			{
				ProductID:   "",
				Code:        "SRV-REV",
				Description: "Inspección Técnica Multipunto Flota",
				ItemType:    ItemTypeServicio,
				Quantity:    2,
				UnitPrice:   95000,
				TaxPct:      19,
				Subtotal:    190000,
			},
		},
		Subtotal:       190000,
		DiscountTotal:  0,
		TaxTotal:       36100,
		Total:          226100,
		PaymentMethod:  "Transferencia / Nequi",
		AmountPaid:     226100,
		PendingBalance: 0,
		Status:         StatusBorrador,
		DianStage:      DianStageSinEnviar,
		Editable:       true,
		Notes:          "Pendiente visto bueno de jefe de flota antes de confirmar",
		Actor:          "caja@empresa.co",
	}

	quotes := []Quote{
		{
			ID:           "COT-3011",
			CreatedAt:    qd,
			CustomerID:   "cli-101",
			CustomerName: "Inversiones Andinas S.A.S.",
			CustomerNIT:  "901.245.880-1",
			ValidUntil:   validUntil,
			Items: []InvoiceItem{
				{
					ProductID:   "prd-101",
					Code:        "PRD-101",
					Description: "Kit Filtro y Lubricante Sintético 5W-30",
					ItemType:    ItemTypeProducto,
					Quantity:    4,
					UnitPrice:   130000,
					TaxPct:      19,
					Subtotal:    520000,
				},
			},
			Subtotal: 520000,
			TaxTotal: 98800,
			Total:    618800,
			Status:   "Vigente",
			Notes:    "Entrega inmediata sujeta a disponibilidad en bodega principal.",
		},
	}

	return []Invoice{inv4, inv3, inv1, inv2}, quotes
}

func DefaultSeedFiscalData(now time.Time, invoices []Invoice) ([]AdjustmentNote, []DianTransmission) {
	var txs []DianTransmission
	var inv1CUFE string
	for _, inv := range invoices {
		if inv.DocStatus == DocStatusBorrador {
			continue
		}
		if inv.ID == "FEVP-9012" {
			inv1CUFE = inv.CUFE
		}
		if strings.TrimSpace(inv.CUFE) != "" {
			txs = append(txs, DianTransmission{
				DocumentKind: DocKindInvoice,
				DocumentID:   inv.ID,
				DianStage:    DianStageAceptada,
				CUFEOrCUDE:   inv.CUFE,
				TrackID:      "TRK-" + strings.ReplaceAll(inv.ID, "-", "") + "-01",
				Environment:  "PRODUCCION",
				SentAt:       inv.IssueDate,
				RespondedAt:  inv.IssueDate,
				Attempts:     1,
			})
		} else {
			txs = append(txs, DianTransmission{
				DocumentKind: DocKindInvoice,
				DocumentID:   inv.ID,
				DianStage:    DianStageSinEnviar,
				Environment:  "PRODUCCION",
				Attempts:     0,
			})
		}
	}

	nd := now.Add(-15 * time.Minute).Format("2006-01-02 15:04")
	note1 := AdjustmentNote{
		ID:                "NC-1001",
		Number:            "NC-1001",
		NoteKind:          NoteKindCredit,
		InvoiceID:         "FEVP-9012",
		ReferencedCUFE:    inv1CUFE,
		CustomerID:        "cli-101",
		CustomerName:      "Inversiones Andinas S.A.S.",
		CustomerNIT:       "901.245.880-1",
		ReasonCode:        "3",
		ReasonDescription: "Rebaja o descuento parcial por volumen corporativo",
		RestockInventory:  false,
		DocStatus:         DocStatusConfirmada,
		DianStage:         DianStageSinEnviar,
		Editable:          true,
		Items: []InvoiceItem{
			{
				Code:        "AJ-DESC",
				Description: "Descuento pronto pago orden OT-704",
				ItemType:    ItemTypeServicio,
				Quantity:    1,
				UnitPrice:   30000,
				TaxPct:      0,
				Subtotal:    30000,
			},
		},
		Subtotal:  30000,
		TaxTotal:  0,
		Total:     30000,
		IssueDate: nd,
		Actor:     "caja@empresa.co",
	}
	txs = append(txs, DianTransmission{
		DocumentKind:   DocKindCreditNote,
		DocumentID:     note1.ID,
		DianStage:      DianStageSinEnviar,
		ReferencedCUFE: inv1CUFE,
		Environment:    "PRODUCCION",
		Attempts:       0,
	})

	return []AdjustmentNote{note1}, txs
}
