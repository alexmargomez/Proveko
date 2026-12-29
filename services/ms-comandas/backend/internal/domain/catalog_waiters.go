package domain

import (
	"ms-comandas/internal/platform/apperr"
	"ms-comandas/internal/platform/money"
	"strings"
)

func ValidateCreateOrderInput(in CreateOrderInput) (CreateOrderInput, error) {
	ch := strings.ToUpper(strings.TrimSpace(in.Channel))
	if ch == "" {
		ch = ChannelMesa
	}
	if ch != ChannelMesa && ch != ChannelDomicilio && ch != ChannelParaLlevar {
		return CreateOrderInput{}, apperr.Validation("Canal de comanda inválido: use MESA, DOMICILIO o PARA_LLEVAR")
	}
	if len(in.Items) == 0 {
		return CreateOrderInput{}, apperr.Validation("Agrega al menos un plato o bebida para crear la comanda")
	}
	for _, it := range in.Items {
		if !money.IsFinite(it.Qty) || it.Qty <= 0 {
			return CreateOrderInput{}, apperr.Validation("La cantidad de cada línea debe ser mayor a cero")
		}
	}

	in.Channel = ch
	in.TableID = strings.TrimSpace(in.TableID)
	in.Waiter = strings.TrimSpace(in.Waiter)
	in.CustomerName = strings.TrimSpace(in.CustomerName)
	in.CustomerPhone = strings.TrimSpace(in.CustomerPhone)
	in.DeliveryAddress = strings.TrimSpace(in.DeliveryAddress)
	in.PaymentHint = strings.TrimSpace(in.PaymentHint)
	if in.Guests < 0 {
		in.Guests = 0
	}

	switch ch {
	case ChannelMesa:
		if in.TableID == "" {
			return CreateOrderInput{}, apperr.Validation("Selecciona una mesa para registrar la comanda en salón")
		}
	case ChannelDomicilio:
		if in.CustomerName == "" {
			return CreateOrderInput{}, apperr.Validation("El nombre del cliente es obligatorio para pedidos a domicilio")
		}
		if in.DeliveryAddress == "" {
			return CreateOrderInput{}, apperr.Validation("La dirección de entrega es obligatoria para pedidos a domicilio")
		}
	case ChannelParaLlevar:
		if in.CustomerName == "" {
			return CreateOrderInput{}, apperr.Validation("El nombre del cliente es obligatorio para pedidos para llevar")
		}
	}
	return in, nil
}

func BuildStandaloneOrder(ordSeqCode string, in CreateOrderInput) DiningTable {
	orderCode := FormatOrderCode(ordSeqCode)
	id := strings.ToLower(strings.TrimSpace(ordSeqCode))
	name := "Para llevar " + orderCode
	zone := "Mostrador / Para llevar"
	waiter := in.Waiter
	if in.Channel == ChannelDomicilio {
		name = "Domicilio " + orderCode
		zone = "Domicilios"
		if waiter == "" {
			waiter = "Despacho Domicilios"
		}
	} else if waiter == "" {
		waiter = "Mostrador Despacho"
	}

	return DiningTable{
		ID:              id,
		Name:            name,
		Zone:            zone,
		Waiter:          waiter,
		Status:          StatusOcupada,
		OrderCode:       orderCode,
		Channel:         in.Channel,
		OrderStage:      StageNueva,
		CustomerName:    in.CustomerName,
		CustomerPhone:   in.CustomerPhone,
		DeliveryAddress: in.DeliveryAddress,
		Guests:          0,
		PaymentHint:     in.PaymentHint,
		OpenedAt:        NowTimestamp(),
		Items:           []OrderItem{},
		Total:           0,
	}
}

func (t *DiningTable) ApplyTableOrderMetadata(ordSeqCode string, in CreateOrderInput) {
	t.Channel = ChannelMesa
	if t.OrderCode == "" && strings.TrimSpace(ordSeqCode) != "" {
		t.OrderCode = FormatOrderCode(ordSeqCode)
	}
	if in.Waiter != "" {
		t.Waiter = in.Waiter
	}
	if in.Guests > 0 {
		t.Guests = in.Guests
	}
	if in.CustomerName != "" {
		t.CustomerName = in.CustomerName
	}
	if in.CustomerPhone != "" {
		t.CustomerPhone = in.CustomerPhone
	}
	if in.PaymentHint != "" {
		t.PaymentHint = in.PaymentHint
	}
	if t.OpenedAt == "" {
		t.OpenedAt = NowTimestamp()
	}
	t.Status = StatusOcupada
	t.OrderStage = StageNueva
}

func requirePositiveFinite(v float64, label string) (float64, error) {
	if !money.IsFinite(v) || v <= 0 {
		return 0, apperr.Validation("El valor de " + label + " debe ser un número positivo válido")
	}
	return money.RoundCents(v), nil
}

func BuildMenuItem(code string, in CreateMenuItemInput) (MenuItem, error) {
	name := strings.TrimSpace(in.Name)
	if name == "" {
		return MenuItem{}, apperr.Validation("El nombre del plato o bebida es obligatorio")
	}
	price, err := requirePositiveFinite(in.SalePrice, "precio de venta")
	if err != nil {
		return MenuItem{}, err
	}
	taxPct := in.TaxPct
	if taxPct < 0 || taxPct > 100 || !money.IsFinite(taxPct) {
		return MenuItem{}, apperr.Validation("El porcentaje de impuesto debe estar entre 0% y 100%")
	}
	category := strings.TrimSpace(in.Category)
	if category == "" {
		category = "Restaurante"
	}
	cleanCode := strings.ToUpper(strings.TrimSpace(code))
	return MenuItem{
		ID:        strings.ToLower(cleanCode),
		Code:      cleanCode,
		Name:      name,
		Category:  category,
		SalePrice: price,
		TaxPct:    money.RoundCents(taxPct),
	}, nil
}

func (m *MenuItem) ApplyMenuItemUpdate(in UpdateMenuItemInput) error {
	name := strings.TrimSpace(in.Name)
	if name == "" {
		return apperr.Validation("El nombre del plato o servicio es obligatorio")
	}
	price, err := requirePositiveFinite(in.SalePrice, "precio de venta")
	if err != nil {
		return err
	}
	if in.TaxPct < 0 || in.TaxPct > 100 || !money.IsFinite(in.TaxPct) {
		return apperr.Validation("El porcentaje de impuesto debe estar entre 0% y 100%")
	}
	category := strings.TrimSpace(in.Category)
	if category == "" {
		category = "Restaurante"
	}
	m.Name = name
	m.Category = category
	m.SalePrice = price
	m.TaxPct = money.RoundCents(in.TaxPct)
	return nil
}

func BuildWaiter(code string, in CreateWaiterInput) (Waiter, error) {
	fullName := strings.TrimSpace(in.FullName)
	if fullName == "" {
		return Waiter{}, apperr.Validation("El nombre completo del mesero es obligatorio")
	}
	zone := strings.TrimSpace(in.Zone)
	if zone == "" {
		zone = "Salón Principal"
	}
	shift := strings.TrimSpace(in.Shift)
	if shift == "" {
		shift = "Turno General"
	}
	active := true
	if in.Active != nil {
		active = *in.Active
	}
	cleanCode := strings.ToUpper(strings.TrimSpace(code))
	return Waiter{
		ID:       strings.ToLower(cleanCode),
		Code:     cleanCode,
		FullName: fullName,
		DocID:    strings.TrimSpace(in.DocID),
		Phone:    strings.TrimSpace(in.Phone),
		Zone:     zone,
		Shift:    shift,
		Active:   active,
	}, nil
}

func (w *Waiter) ApplyWaiterUpdate(in UpdateWaiterInput) error {
	fullName := strings.TrimSpace(in.FullName)
	if fullName == "" {
		return apperr.Validation("El nombre completo del mesero es obligatorio")
	}
	zone := strings.TrimSpace(in.Zone)
	if zone == "" {
		zone = "Salón Principal"
	}
	shift := strings.TrimSpace(in.Shift)
	if shift == "" {
		shift = "Turno General"
	}
	w.FullName = fullName
	w.DocID = strings.TrimSpace(in.DocID)
	w.Phone = strings.TrimSpace(in.Phone)
	w.Zone = zone
	w.Shift = shift
	if in.Active != nil {
		w.Active = *in.Active
	}
	return nil
}

func NormalizeOrderItemInput(in AddOrderItemInput) (AddOrderItemInput, error) {
	qty, err := requirePositiveFinite(in.Qty, "cantidad")
	if err != nil {
		return AddOrderItemInput{}, err
	}
	price, err := requirePositiveFinite(in.Price, "precio unitario")
	if err != nil {
		return AddOrderItemInput{}, err
	}
	name := strings.TrimSpace(in.Name)
	if name == "" {
		return AddOrderItemInput{}, apperr.Validation("El nombre del plato o bebida es obligatorio")
	}
	return AddOrderItemInput{
		ProductID: strings.TrimSpace(in.ProductID),
		Name:      name,
		Price:     price,
		Qty:       qty,
		Note:      strings.TrimSpace(in.Note),
	}, nil
}

func (t *DiningTable) AddOrMergeItem(in AddOrderItemInput) (OrderItem, bool, error) {
	norm, err := NormalizeOrderItemInput(in)
	if err != nil {
		return OrderItem{}, false, err
	}
	if strings.TrimSpace(t.Channel) == "" {
		t.Channel = ChannelMesa
	}
	wasFree := t.Status == StatusLibre || t.OrderStage == StageLibre || strings.TrimSpace(t.OrderStage) == ""

	for i := range t.Items {
		if norm.ProductID != "" && t.Items[i].ProductID == norm.ProductID && t.Items[i].Note == norm.Note {
			t.Items[i].Qty = money.RoundCents(t.Items[i].Qty + norm.Qty)
			t.Items[i].Price = norm.Price
			t.RecomputeTotal()
			if wasFree {
				t.Status = StatusOcupada
				t.OrderStage = StageNueva
			}
			if t.OpenedAt == "" {
				t.OpenedAt = NowTimestamp()
			}
			return t.Items[i], true, nil
		}
	}
	created := OrderItem{
		ItemID:    money.NewID("itm"),
		ProductID: norm.ProductID,
		Name:      norm.Name,
		Qty:       norm.Qty,
		Price:     norm.Price,
		Note:      norm.Note,
	}
	t.Items = append(t.Items, created)
	t.RecomputeTotal()
	if wasFree {
		t.Status = StatusOcupada
		t.OrderStage = StageNueva
	}
	if t.OpenedAt == "" {
		t.OpenedAt = NowTimestamp()
	}
	return created, false, nil
}

func (t *DiningTable) RemoveItem(itemID string) error {
	target := strings.TrimSpace(itemID)
	if target == "" {
		return apperr.Validation("El identificador de la línea es obligatorio")
	}
	found := -1
	for i := range t.Items {
		if t.Items[i].ItemID == target {
			found = i
			break
		}
	}
	if found < 0 {
		return apperr.NotFound("Plato o bebida no encontrado en la comanda")
	}
	t.Items = append(t.Items[:found], t.Items[found+1:]...)
	t.RecomputeTotal()
	if len(t.Items) == 0 {
		t.Status = StatusLibre
		t.OrderStage = StageLibre
		if !t.IsStandaloneTicket() {
			t.OrderCode = ""
			t.OpenedAt = ""
		}
	}
	return nil
}

func (t *DiningTable) SendToKitchen() error {
	if len(t.Items) == 0 {
		return apperr.Validation("Agrega al menos un plato o bebida antes de enviar la comanda a cocina")
	}
	if t.Status != StatusOcupada && t.Status != StatusEnCocina {
		return apperr.Conflict("La mesa debe estar ocupada para enviar pedido a cocina")
	}
	t.Status = StatusEnCocina
	t.OrderStage = StagePreparando
	return nil
}

func (t *DiningTable) MarkReady() error {
	if t.Status != StatusEnCocina && t.OrderStage != StagePreparando {
		return apperr.Conflict("La comanda no se encuentra pendiente en preparación de cocina")
	}
	if len(t.Items) == 0 {
		t.Status = StatusLibre
		t.OrderStage = StageLibre
	} else {
		t.Status = StatusOcupada
		t.OrderStage = StageLista
	}
	return nil
}
