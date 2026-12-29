package domain

import (
	"ms-inventario/internal/platform/apperr"
	"ms-inventario/internal/platform/money"
	"strings"
)

func (in TransferProductInput) EffectiveNote() string {
	if v := strings.TrimSpace(in.Note); v != "" {
		return v
	}
	return strings.TrimSpace(in.Notes)
}

func ValidateTransferRequest(src *Product, targetWh *Warehouse, rawQty float64) (float64, error) {
	if src == nil {
		return 0, apperr.NotFound("Producto origen no encontrado")
	}
	if targetWh == nil || strings.TrimSpace(targetWh.ID) == "" {
		return 0, apperr.NotFound("Bodega destino no encontrada")
	}
	if src.WarehouseID == targetWh.ID {
		return 0, apperr.Validation("La bodega destino debe ser diferente a la bodega de origen")
	}
	if !money.IsFinite(rawQty) || rawQty <= 0 {
		return 0, apperr.Validation("La cantidad a trasladar debe ser mayor a cero")
	}
	qty := money.RoundCents(rawQty)
	if qty <= 0 {
		return 0, apperr.Validation("La cantidad a trasladar debe ser mayor a cero")
	}
	if money.RoundCents(src.Stock-qty) < 0 {
		return 0, apperr.Conflict("Stock insuficiente para trasladar " + src.Name)
	}
	return qty, nil
}

type CreateSupplyRequestInput struct {
	Area        string  `json:"area"`
	Requester   string  `json:"requester"`
	ProductID   string  `json:"productId"`
	ProductName string  `json:"productName"`
	Qty         float64 `json:"qty"`
	Status      string  `json:"status"`
	Notes       string  `json:"notes"`
}

func NewSupplyRequest(id, code, date string, in CreateSupplyRequestInput, resolvedProductName string) (*SupplyRequest, error) {
	prodName := strings.TrimSpace(resolvedProductName)
	if prodName == "" {
		prodName = strings.TrimSpace(in.ProductName)
	}
	if prodName == "" {
		return nil, apperr.Validation("Debe seleccionar o especificar el insumo solicitado")
	}
	if !money.IsFinite(in.Qty) || in.Qty <= 0 {
		return nil, apperr.Validation("La cantidad solicitada debe ser mayor a cero")
	}
	qty := money.RoundCents(in.Qty)
	if qty <= 0 {
		return nil, apperr.Validation("La cantidad solicitada debe ser mayor a cero")
	}
	area := strings.TrimSpace(in.Area)
	if area == "" {
		area = strings.TrimSpace(in.Requester)
	}
	if area == "" {
		area = DefaultRequestArea
	}
	status := strings.TrimSpace(in.Status)
	if status == "" {
		status = DefaultRequestStatus
	}
	if strings.TrimSpace(id) == "" {
		id = money.NewID("req")
	}
	return &SupplyRequest{
		ID:          id,
		Code:        strings.TrimSpace(code),
		Date:        date,
		Area:        area,
		ProductID:   strings.TrimSpace(in.ProductID),
		ProductName: prodName,
		Qty:         qty,
		Status:      status,
		Notes:       strings.TrimSpace(in.Notes),
	}, nil
}

func ValidateDeductItems(items []StockDeltaItem) ([]StockDeltaItem, map[string]float64, error) {
	if len(items) == 0 {
		return nil, nil, apperr.Validation("Debe indicar al menos un producto para descontar inventario")
	}
	normalized := make([]StockDeltaItem, 0, len(items))
	required := make(map[string]float64, len(items))

	for _, raw := range items {
		pid := strings.TrimSpace(raw.ProductID)
		if pid == "" {
			return nil, nil, apperr.Validation("El identificador del producto es obligatorio")
		}
		if !money.IsFinite(raw.Quantity) || raw.Quantity <= 0 {
			return nil, nil, apperr.Validation("La cantidad a descontar debe ser un número finito mayor a cero")
		}
		qty := money.RoundCents(raw.Quantity)
		if qty <= 0 {
			return nil, nil, apperr.Validation("La cantidad a descontar debe ser mayor a cero")
		}
		required[pid] = money.RoundCents(required[pid] + qty)
		normalized = append(normalized, StockDeltaItem{
			ProductID:    pid,
			Quantity:     qty,
			UnitCost:     raw.UnitCost,
			WarehouseID:  strings.TrimSpace(raw.WarehouseID),
			MovementType: MovementSalidaVenta,
			ReferenceDoc: strings.TrimSpace(raw.ReferenceDoc),
			Actor:        strings.TrimSpace(raw.Actor),
		})
	}
	return normalized, required, nil
}

func ValidateRestockItems(items []StockDeltaItem) ([]StockDeltaItem, error) {
	if len(items) == 0 {
		return nil, apperr.Validation("Debe indicar al menos un producto para reabastecer inventario")
	}
	normalized := make([]StockDeltaItem, 0, len(items))
	for _, raw := range items {
		pid := strings.TrimSpace(raw.ProductID)
		if pid == "" {
			return nil, apperr.Validation("El identificador del producto es obligatorio")
		}
		if !money.IsFinite(raw.Quantity) || raw.Quantity <= 0 {
			return nil, apperr.Validation("La cantidad a ingresar debe ser un número finito mayor a cero")
		}
		qty := money.RoundCents(raw.Quantity)
		if qty <= 0 {
			return nil, apperr.Validation("La cantidad a ingresar debe ser mayor a cero")
		}
		if !money.IsFinite(raw.UnitCost) || raw.UnitCost < 0 {
			return nil, apperr.Validation("El costo unitario no puede ser negativo")
		}
		normalized = append(normalized, StockDeltaItem{
			ProductID:    pid,
			Quantity:     qty,
			UnitCost:     money.RoundCents(raw.UnitCost),
			WarehouseID:  strings.TrimSpace(raw.WarehouseID),
			MovementType: NormalizeRestockMovementType(raw.MovementType),
			ReferenceDoc: strings.TrimSpace(raw.ReferenceDoc),
			Actor:        strings.TrimSpace(raw.Actor),
		})
	}
	return normalized, nil
}
