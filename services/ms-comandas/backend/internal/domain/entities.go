package domain

import (
	"fmt"
	"ms-comandas/internal/platform/apperr"
	"ms-comandas/internal/platform/money"
	"strconv"
	"strings"
	"time"
)

const (
	StatusLibre    = "Libre"
	StatusOcupada  = "Ocupada"
	StatusEnCocina = "En Cocina"

	ChannelMesa       = "MESA"
	ChannelDomicilio  = "DOMICILIO"
	ChannelParaLlevar = "PARA_LLEVAR"

	StageLibre      = "LIBRE"
	StageNueva      = "NUEVA"
	StagePreparando = "PREPARANDO"
	StageLista      = "LISTA"
	StageEntregada  = "ENTREGADA"

	DemoBaseTableSeq  = 106
	DemoBaseMenuSeq   = 208
	DemoBaseWaiterSeq = 304
	DemoBaseOrderSeq  = 47
	BaseTableSeq      = 100
	BaseMenuSeq       = 200
	BaseWaiterSeq     = 300
	BaseOrderSeq      = 0
)

type MenuItem struct {
	ID        string  `json:"id"`
	Code      string  `json:"code"`
	Name      string  `json:"name"`
	Category  string  `json:"category"`
	SalePrice float64 `json:"salePrice"`
	TaxPct    float64 `json:"taxPct"`
}

type Waiter struct {
	ID       string `json:"id"`
	Code     string `json:"code"`
	FullName string `json:"fullName"`
	DocID    string `json:"docId"`
	Phone    string `json:"phone"`
	Zone     string `json:"zone"`
	Shift    string `json:"shift"`
	Active   bool   `json:"active"`
}

type OrderItem struct {
	ItemID    string  `json:"itemId"`
	ProductID string  `json:"productId"`
	Name      string  `json:"name"`
	Qty       float64 `json:"qty"`
	Price     float64 `json:"price"`
	Note      string  `json:"note"`
}

type DiningTable struct {
	ID              string      `json:"id"`
	Name            string      `json:"name"`
	Zone            string      `json:"zone"`
	Waiter          string      `json:"waiter"`
	Status          string      `json:"status"`
	OrderCode       string      `json:"orderCode"`
	Channel         string      `json:"channel"`
	OrderStage      string      `json:"orderStage"`
	CustomerName    string      `json:"customerName"`
	CustomerPhone   string      `json:"customerPhone"`
	DeliveryAddress string      `json:"deliveryAddress"`
	Guests          int         `json:"guests"`
	PaymentHint     string      `json:"paymentHint"`
	OpenedAt        string      `json:"openedAt"`
	Items           []OrderItem `json:"items"`
	Total           float64     `json:"total"`
}

func NowTimestamp() string {
	return time.Now().UTC().Format(time.RFC3339)
}

func FormatOrderCode(seqCode string) string {
	clean := strings.TrimSpace(seqCode)
	if clean == "" {
		return ""
	}
	if strings.HasPrefix(clean, "#") {
		return clean
	}
	parts := strings.Split(clean, "-")
	last := parts[len(parts)-1]
	if n, err := strconv.Atoi(last); err == nil && n > 0 {
		if n < 10000 {
			return fmt.Sprintf("#%04d", n)
		}
		return fmt.Sprintf("#%d", n)
	}
	return "#" + strings.ToUpper(clean)
}

func (t DiningTable) Clone() DiningTable {
	itemsCopy := make([]OrderItem, len(t.Items))
	copy(itemsCopy, t.Items)
	t.Items = itemsCopy
	return t
}

func (t *DiningTable) IsStandaloneTicket() bool {
	ch := strings.ToUpper(strings.TrimSpace(t.Channel))
	return ch == ChannelDomicilio || ch == ChannelParaLlevar
}

func (t *DiningTable) NormalizeState() {
	if t.Items == nil {
		t.Items = []OrderItem{}
	}
	ch := strings.ToUpper(strings.TrimSpace(t.Channel))
	if ch != ChannelMesa && ch != ChannelDomicilio && ch != ChannelParaLlevar {
		ch = ChannelMesa
	}
	t.Channel = ch

	stage := strings.ToUpper(strings.TrimSpace(t.OrderStage))
	switch {
	case t.Status == StatusLibre && len(t.Items) == 0:
		t.OrderStage = StageLibre
	case t.Status == StatusEnCocina:
		t.OrderStage = StagePreparando
	case stage == StageNueva || stage == StagePreparando || stage == StageLista || stage == StageEntregada:
		t.OrderStage = stage
	case t.Status != StatusLibre || len(t.Items) > 0:
		t.OrderStage = StageNueva
		if t.Status == StatusLibre {
			t.Status = StatusOcupada
		}
	default:
		t.OrderStage = StageLibre
	}
}

func (t *DiningTable) RecomputeTotal() {
	var sum float64
	for _, it := range t.Items {
		sum += it.Qty * it.Price
	}
	t.Total = money.RoundCents(sum)
}

type CreateTableInput struct {
	Name   string `json:"name"`
	Zone   string `json:"zone"`
	Waiter string `json:"waiter"`
	Guests int    `json:"guests"`
}

type UpdateTableInput struct {
	Name   string `json:"name"`
	Zone   string `json:"zone"`
	Waiter string `json:"waiter"`
	Guests int    `json:"guests"`
}

type CreateMenuItemInput struct {
	Name      string  `json:"name"`
	Category  string  `json:"category"`
	SalePrice float64 `json:"salePrice"`
	TaxPct    float64 `json:"taxPct"`
}

type UpdateMenuItemInput struct {
	Name      string  `json:"name"`
	Category  string  `json:"category"`
	SalePrice float64 `json:"salePrice"`
	TaxPct    float64 `json:"taxPct"`
}

type CreateWaiterInput struct {
	FullName string `json:"fullName"`
	DocID    string `json:"docId"`
	Phone    string `json:"phone"`
	Zone     string `json:"zone"`
	Shift    string `json:"shift"`
	Active   *bool  `json:"active"`
}

type UpdateWaiterInput struct {
	FullName string `json:"fullName"`
	DocID    string `json:"docId"`
	Phone    string `json:"phone"`
	Zone     string `json:"zone"`
	Shift    string `json:"shift"`
	Active   *bool  `json:"active"`
}

type AddOrderItemInput struct {
	ProductID string  `json:"productId"`
	Name      string  `json:"name"`
	Price     float64 `json:"price"`
	Qty       float64 `json:"qty"`
	Note      string  `json:"note"`
}

type CreateOrderInput struct {
	Channel         string              `json:"channel"`
	TableID         string              `json:"tableId"`
	Waiter          string              `json:"waiter"`
	CustomerName    string              `json:"customerName"`
	CustomerPhone   string              `json:"customerPhone"`
	DeliveryAddress string              `json:"deliveryAddress"`
	Guests          int                 `json:"guests"`
	PaymentHint     string              `json:"paymentHint"`
	Items           []AddOrderItemInput `json:"items"`
}

type OrderHistoryRecord struct {
	ID              string      `json:"id"`
	OrderCode       string      `json:"orderCode"`
	Channel         string      `json:"channel"`
	TableID         string      `json:"tableId"`
	TableName       string      `json:"tableName"`
	Zone            string      `json:"zone"`
	Waiter          string      `json:"waiter"`
	CustomerName    string      `json:"customerName"`
	CustomerPhone   string      `json:"customerPhone"`
	DeliveryAddress string      `json:"deliveryAddress"`
	Guests          int         `json:"guests"`
	PaymentHint     string      `json:"paymentHint"`
	OpenedAt        string      `json:"openedAt"`
	ClosedAt        string      `json:"closedAt"`
	InvoiceNumber   string      `json:"invoiceNumber"`
	Status          string      `json:"status"`
	Total           float64     `json:"total"`
	Items           []OrderItem `json:"items"`
}

func (h OrderHistoryRecord) Clone() OrderHistoryRecord {
	cp := make([]OrderItem, len(h.Items))
	copy(cp, h.Items)
	h.Items = cp
	return h
}

type GastroState struct {
	NextMenuCode   string               `json:"nextMenuCode"`
	NextWaiterCode string               `json:"nextWaiterCode"`
	Tables         []DiningTable        `json:"tables"`
	Products       []MenuItem           `json:"products"`
	Waiters        []Waiter             `json:"waiters"`
	OrderHistory   []OrderHistoryRecord `json:"orderHistory"`
}

func formatTableName(raw string) (string, error) {
	name := strings.TrimSpace(raw)
	if name == "" {
		return "", apperr.Validation("El nombre o número de la mesa es obligatorio")
	}
	lower := strings.ToLower(name)
	if !strings.Contains(lower, "mesa") && !strings.Contains(lower, "barra") && !strings.Contains(lower, "terraza") && !strings.Contains(lower, "reserv") && !strings.Contains(lower, "vip") {
		name = "Mesa " + name
	}
	return name, nil
}

func BuildDiningTable(id string, in CreateTableInput) (DiningTable, error) {
	name, err := formatTableName(in.Name)
	if err != nil {
		return DiningTable{}, err
	}
	zone := strings.TrimSpace(in.Zone)
	if zone == "" {
		zone = "Salón Principal"
	}
	waiter := strings.TrimSpace(in.Waiter)
	if waiter == "" {
		waiter = "Mesero Turno"
	}
	guests := in.Guests
	if guests < 0 {
		guests = 0
	}
	return DiningTable{
		ID:         strings.ToLower(strings.TrimSpace(id)),
		Name:       name,
		Zone:       zone,
		Waiter:     waiter,
		Status:     StatusLibre,
		Channel:    ChannelMesa,
		OrderStage: StageLibre,
		Guests:     guests,
		Items:      []OrderItem{},
		Total:      0,
	}, nil
}

func (t *DiningTable) ApplyTableUpdate(in UpdateTableInput) error {
	if t.IsStandaloneTicket() {
		return apperr.Validation("Solo se pueden editar mesas físicas de salón")
	}
	name, err := formatTableName(in.Name)
	if err != nil {
		return err
	}
	zone := strings.TrimSpace(in.Zone)
	if zone == "" {
		zone = "Salón Principal"
	}
	waiter := strings.TrimSpace(in.Waiter)
	if waiter == "" {
		waiter = "Mesero Turno"
	}
	t.Name = name
	t.Zone = zone
	t.Waiter = waiter
	if in.Guests > 0 {
		t.Guests = in.Guests
	}
	return nil
}
