package domain

import (
	"ms-comandas/internal/platform/apperr"
	"ms-comandas/internal/platform/money"
	"strings"
	"time"
)

func (t *DiningTable) SetStage(stage string) error {
	if len(t.Items) == 0 {
		return apperr.Validation("Agrega al menos un plato o bebida antes de actualizar la etapa de la comanda")
	}
	clean := strings.ToUpper(strings.TrimSpace(stage))
	switch clean {
	case StageNueva:
		t.OrderStage = StageNueva
		t.Status = StatusOcupada
	case StagePreparando:
		t.OrderStage = StagePreparando
		t.Status = StatusEnCocina
	case StageLista:
		t.OrderStage = StageLista
		t.Status = StatusOcupada
	case StageEntregada:
		t.OrderStage = StageEntregada
		t.Status = StatusOcupada
	default:
		return apperr.Validation("Etapa de comanda inválida: use NUEVA, PREPARANDO, LISTA o ENTREGADA")
	}
	return nil
}

func BuildOrderHistoryRecord(tbl DiningTable, invoiceNumber string, now time.Time) OrderHistoryRecord {
	cloned := tbl.Clone()
	cloned.NormalizeState()
	cloned.RecomputeTotal()
	code := strings.TrimSpace(cloned.OrderCode)
	if code == "" {
		code = FormatOrderCode(cloned.ID)
	}
	opened := strings.TrimSpace(cloned.OpenedAt)
	if opened == "" {
		opened = now.UTC().Format("2006-01-02 15:04")
	}
	inv := strings.TrimSpace(invoiceNumber)
	return OrderHistoryRecord{
		ID:              money.NewID("hst"),
		OrderCode:       code,
		Channel:         cloned.Channel,
		TableID:         cloned.ID,
		TableName:       cloned.Name,
		Zone:            cloned.Zone,
		Waiter:          cloned.Waiter,
		CustomerName:    cloned.CustomerName,
		CustomerPhone:   cloned.CustomerPhone,
		DeliveryAddress: cloned.DeliveryAddress,
		Guests:          cloned.Guests,
		PaymentHint:     cloned.PaymentHint,
		OpenedAt:        opened,
		ClosedAt:        now.UTC().Format("2006-01-02 15:04"),
		InvoiceNumber:   inv,
		Status:          "FACTURADA",
		Total:           cloned.Total,
		Items:           cloned.Items,
	}
}

func (t *DiningTable) ClearAfterInvoice() {
	t.Items = []OrderItem{}
	t.Total = 0
	t.Status = StatusLibre
	t.OrderStage = StageLibre
	t.OrderCode = ""
	t.CustomerName = ""
	t.CustomerPhone = ""
	t.DeliveryAddress = ""
	t.PaymentHint = ""
	t.OpenedAt = ""
}

func DemoMenuItems() []MenuItem {
	return []MenuItem{
		{ID: "mnu-201", Code: "MNU-201", Name: "Punta de Anca a la Parrilla 350g", Category: "Restaurante — Fuertes", SalePrice: 48000, TaxPct: 8},
		{ID: "mnu-202", Code: "MNU-202", Name: "Salmón Sellado en Mantequilla de Finas Hierbas", Category: "Restaurante — Fuertes", SalePrice: 52000, TaxPct: 8},
		{ID: "mnu-203", Code: "MNU-203", Name: "Ceviche Clásico de Camarón", Category: "Restaurante — Entradas", SalePrice: 32000, TaxPct: 8},
		{ID: "mnu-204", Code: "MNU-204", Name: "Limonada de Coco Natural", Category: "Barra y Bebidas", SalePrice: 12000, TaxPct: 8},
		{ID: "mnu-205", Code: "MNU-205", Name: "Café Espresso Doble Origen", Category: "Postres y Cafetería", SalePrice: 8500, TaxPct: 8},
		{ID: "mnu-206", Code: "MNU-206", Name: "Lomo al Trapo con Papas Rústicas", Category: "Restaurante — Fuertes", SalePrice: 54000, TaxPct: 8},
		{ID: "mnu-207", Code: "MNU-207", Name: "Carpaccio Artesanal de Res", Category: "Restaurante — Entradas", SalePrice: 29000, TaxPct: 8},
		{ID: "mnu-208", Code: "MNU-208", Name: "Volcán Tibio de Chocolate Artesanal", Category: "Postres y Cafetería", SalePrice: 18500, TaxPct: 8},
	}
}

func DemoWaiters() []Waiter {
	return []Waiter{
		{ID: "msr-301", Code: "MSR-301", FullName: "Camila Restrepo", DocID: "1.037.612.845", Phone: "312 458 9021", Zone: "Salón Principal", Shift: "Turno Completo", Active: true},
		{ID: "msr-302", Code: "MSR-302", FullName: "Andrés Mejía", DocID: "1.017.204.519", Phone: "300 845 1290", Zone: "Terraza", Shift: "Turno Tarde / Noche", Active: true},
		{ID: "msr-303", Code: "MSR-303", FullName: "Laura Pineda", DocID: "1.152.448.703", Phone: "315 620 4418", Zone: "VIP / Reservados", Shift: "Turno Apertura", Active: true},
		{ID: "msr-304", Code: "MSR-304", FullName: "Santiago Ríos", DocID: "1.036.981.330", Phone: "320 714 0092", Zone: "Barra", Shift: "Turno Noche", Active: true},
	}
}

func DemoOrderHistory() []OrderHistoryRecord {
	today := time.Now().UTC().Format("2006-01-02")
	return []OrderHistoryRecord{
		{
			ID:            "hst-seed-40",
			OrderCode:     "#0040",
			Channel:       ChannelMesa,
			TableID:       "tbl-103",
			TableName:     "Mesa 3",
			Zone:          "Salón Principal",
			Waiter:        "Camila Restrepo",
			CustomerName:  "Grupo Empresarial del Río",
			Guests:        4,
			PaymentHint:   "Tarjeta crédito / débito",
			OpenedAt:      today + " 12:15",
			ClosedAt:      today + " 13:20",
			InvoiceNumber: "FEVP-9011",
			Status:        "FACTURADA",
			Total:         137000,
			Items: []OrderItem{
				{ItemID: "itm-hst-40a", ProductID: "mnu-201", Name: "Punta de Anca a la Parrilla 350g", Qty: 2, Price: 48000, Note: "Término medio"},
				{ItemID: "itm-hst-40b", ProductID: "mnu-204", Name: "Limonada de Coco Natural", Qty: 2, Price: 12000, Note: ""},
				{ItemID: "itm-hst-40c", ProductID: "mnu-205", Name: "Café Espresso Doble Origen", Qty: 2, Price: 8500, Note: ""},
			},
		},
		{
			ID:              "hst-seed-39",
			OrderCode:       "#0039",
			Channel:         ChannelDomicilio,
			TableID:         "ord-39",
			TableName:       "Domicilio #0039",
			Zone:            "Domicilios",
			Waiter:          "Despacho Domicilios",
			CustomerName:    "Daniela Montoya",
			CustomerPhone:   "314 709 2210",
			DeliveryAddress: "Transversal 5A # 45-120 Edificio Olivos",
			PaymentHint:     "Transferencia electrónica",
			OpenedAt:        today + " 11:40",
			ClosedAt:        today + " 12:18",
			InvoiceNumber:   "FEVP-9010",
			Status:          "FACTURADA",
			Total:           64000,
			Items: []OrderItem{
				{ItemID: "itm-hst-39a", ProductID: "mnu-202", Name: "Salmón Sellado en Mantequilla de Finas Hierbas", Qty: 1, Price: 52000, Note: "Salsa aparte"},
				{ItemID: "itm-hst-39b", ProductID: "mnu-204", Name: "Limonada de Coco Natural", Qty: 1, Price: 12000, Note: ""},
			},
		},
	}
}

func DemoDiningTables() []DiningTable {
	return []DiningTable{
		{
			ID:              "ord-47",
			Name:            "Domicilio #0047",
			Zone:            "Domicilios",
			Waiter:          "Despacho Domicilios",
			Status:          StatusOcupada,
			OrderCode:       "#0047",
			Channel:         ChannelDomicilio,
			OrderStage:      StageNueva,
			CustomerName:    "Valentina Gómez",
			CustomerPhone:   "300 412 8890",
			DeliveryAddress: "Cra 43A # 18-45 Apto 602, El Poblado",
			Guests:          0,
			PaymentHint:     "Efectivo — devuelta de $100.000",
			OpenedAt:        "Hace 3 min",
			Items: []OrderItem{
				{ItemID: "itm-seed-47a", ProductID: "mnu-202", Name: "Salmón Sellado en Mantequilla de Finas Hierbas", Qty: 1, Price: 52000, Note: "Sin cebolla, salsa aparte"},
				{ItemID: "itm-seed-47b", ProductID: "mnu-204", Name: "Limonada de Coco Natural", Qty: 2, Price: 12000, Note: ""},
			},
			Total: 76000,
		},
		{
			ID:           "tbl-102",
			Name:         "Mesa 2",
			Zone:         "Terraza",
			Waiter:       "Andrés Mejía",
			Status:       StatusOcupada,
			OrderCode:    "#0046",
			Channel:      ChannelMesa,
			OrderStage:   StageNueva,
			CustomerName: "Familia Cárdenas",
			Guests:       3,
			PaymentHint:  "Tarjeta crédito en mesa",
			OpenedAt:     "Hace 5 min",
			Items: []OrderItem{
				{ItemID: "itm-seed-102a", ProductID: "mnu-203", Name: "Ceviche Clásico de Camarón", Qty: 1, Price: 32000, Note: "Sin cebolla roja"},
				{ItemID: "itm-seed-102b", ProductID: "mnu-207", Name: "Carpaccio Artesanal de Res", Qty: 1, Price: 29000, Note: ""},
			},
			Total: 61000,
		},
		{
			ID:           "tbl-101",
			Name:         "Mesa 1",
			Zone:         "Salón Principal",
			Waiter:       "Camila Restrepo",
			Status:       StatusEnCocina,
			OrderCode:    "#0044",
			Channel:      ChannelMesa,
			OrderStage:   StagePreparando,
			CustomerName: "Reserva Corporativa Norte",
			Guests:       4,
			PaymentHint:  "Transferencia empresarial",
			OpenedAt:     "Hace 12 min",
			Items: []OrderItem{
				{ItemID: "itm-seed-101a", ProductID: "mnu-201", Name: "Punta de Anca a la Parrilla 350g", Qty: 2, Price: 48000, Note: "Término 3/4"},
				{ItemID: "itm-seed-101b", ProductID: "mnu-204", Name: "Limonada de Coco Natural", Qty: 2, Price: 12000, Note: ""},
			},
			Total: 120000,
		},
		{
			ID:              "ord-45",
			Name:            "Para llevar #0045",
			Zone:            "Mostrador / Para llevar",
			Waiter:          "Mostrador Despacho",
			Status:          StatusEnCocina,
			OrderCode:       "#0045",
			Channel:         ChannelParaLlevar,
			OrderStage:      StagePreparando,
			CustomerName:    "Sebastián Morales",
			CustomerPhone:   "315 780 2314",
			DeliveryAddress: "Recoge en mostrador principal",
			Guests:          0,
			PaymentHint:     "Pago con código QR",
			OpenedAt:        "Hace 9 min",
			Items: []OrderItem{
				{ItemID: "itm-seed-45a", ProductID: "mnu-206", Name: "Lomo al Trapo con Papas Rústicas", Qty: 1, Price: 54000, Note: "Empaque térmico individual"},
				{ItemID: "itm-seed-45b", ProductID: "mnu-208", Name: "Volcán Tibio de Chocolate Artesanal", Qty: 1, Price: 18500, Note: ""},
			},
			Total: 72500,
		},
		{
			ID:              "ord-43",
			Name:            "Domicilio #0043",
			Zone:            "Domicilios",
			Waiter:          "Mensajería Propia",
			Status:          StatusOcupada,
			OrderCode:       "#0043",
			Channel:         ChannelDomicilio,
			OrderStage:      StageLista,
			CustomerName:    "Carolina Ospina",
			CustomerPhone:   "310 654 1198",
			DeliveryAddress: "Calle 10B # 36-22 Oficina 404",
			Guests:          0,
			PaymentHint:     "Datáfono inalámbrico",
			OpenedAt:        "Hace 18 min",
			Items: []OrderItem{
				{ItemID: "itm-seed-43a", ProductID: "mnu-203", Name: "Ceviche Clásico de Camarón", Qty: 2, Price: 32000, Note: "Picante medio"},
				{ItemID: "itm-seed-43b", ProductID: "mnu-205", Name: "Café Espresso Doble Origen", Qty: 2, Price: 8500, Note: ""},
			},
			Total: 81000,
		},
		{
			ID:           "tbl-105",
			Name:         "Reservado VIP 1",
			Zone:         "VIP / Reservados",
			Waiter:       "Camila Restrepo",
			Status:       StatusOcupada,
			OrderCode:    "#0041",
			Channel:      ChannelMesa,
			OrderStage:   StageEntregada,
			CustomerName: "Dr. Mauricio Henao",
			Guests:       2,
			PaymentHint:  "Factura electrónica corporativa",
			OpenedAt:     "Hace 34 min",
			Items: []OrderItem{
				{ItemID: "itm-seed-105a", ProductID: "mnu-206", Name: "Lomo al Trapo con Papas Rústicas", Qty: 1, Price: 54000, Note: "Bien asado"},
				{ItemID: "itm-seed-105b", ProductID: "mnu-202", Name: "Salmón Sellado en Mantequilla de Finas Hierbas", Qty: 1, Price: 52000, Note: ""},
				{ItemID: "itm-seed-105c", ProductID: "mnu-204", Name: "Limonada de Coco Natural", Qty: 2, Price: 12000, Note: "Sin azúcar"},
			},
			Total: 130000,
		},
		{
			ID:              "ord-42",
			Name:            "Para llevar #0042",
			Zone:            "Mostrador / Para llevar",
			Waiter:          "Mostrador Despacho",
			Status:          StatusOcupada,
			OrderCode:       "#0042",
			Channel:         ChannelParaLlevar,
			OrderStage:      StageEntregada,
			CustomerName:    "Natalia Vélez",
			CustomerPhone:   "320 911 4502",
			DeliveryAddress: "Entregado en barra de despacho",
			Guests:          0,
			PaymentHint:     "Contado efectivo",
			OpenedAt:        "Hace 26 min",
			Items: []OrderItem{
				{ItemID: "itm-seed-42a", ProductID: "mnu-201", Name: "Punta de Anca a la Parrilla 350g", Qty: 1, Price: 48000, Note: "Término medio"},
			},
			Total: 48000,
		},
		{
			ID:         "tbl-103",
			Name:       "Mesa 3",
			Zone:       "Salón Principal",
			Waiter:     "Camila Restrepo",
			Status:     StatusLibre,
			Channel:    ChannelMesa,
			OrderStage: StageLibre,
			Guests:     4,
			Items:      []OrderItem{},
			Total:      0,
		},
		{
			ID:         "tbl-104",
			Name:       "Mesa 4",
			Zone:       "Terraza",
			Waiter:     "Andrés Mejía",
			Status:     StatusLibre,
			Channel:    ChannelMesa,
			OrderStage: StageLibre,
			Guests:     4,
			Items:      []OrderItem{},
			Total:      0,
		},
		{
			ID:         "tbl-106",
			Name:       "Reservado VIP 2",
			Zone:       "VIP / Reservados",
			Waiter:     "Camila Restrepo",
			Status:     StatusLibre,
			Channel:    ChannelMesa,
			OrderStage: StageLibre,
			Guests:     6,
			Items:      []OrderItem{},
			Total:      0,
		},
	}
}
