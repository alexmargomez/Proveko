package backend_test

import (
	"bytes"
	"encoding/json"
	"go/parser"
	"go/token"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"ms-contabilidad/backend"
	"ms-contabilidad/internal/domain"
	"ms-contabilidad/internal/platform/config"
	"ms-contabilidad/internal/platform/money"
	"ms-contabilidad/internal/platform/security"
)

func TestHexagonalASTPurity(t *testing.T) {
	forbidden := []string{
		"github.com/jackc/pgx/v5",
		"github.com/go-chi/chi/v5",
		"net/http",
		"google.golang.org/grpc",
	}
	for _, dir := range []string{"../internal/domain", "../internal/application"} {
		entries, err := os.ReadDir(dir)
		if err != nil {
			t.Fatalf("read %s: %v", dir, err)
		}
		fset := token.NewFileSet()
		for _, ent := range entries {
			if ent.IsDir() || !strings.HasSuffix(ent.Name(), ".go") {
				continue
			}
			f, err := parser.ParseFile(fset, filepath.Join(dir, ent.Name()), nil, parser.ImportsOnly)
			if err != nil {
				t.Fatalf("parse %s: %v", ent.Name(), err)
			}
			for _, imp := range f.Imports {
				impPath := strings.Trim(imp.Path.Value, `"`)
				for _, bad := range forbidden {
					if impPath == bad || strings.HasPrefix(impPath, bad+"/") {
						t.Fatalf("forbidden import %q in %s/%s", impPath, dir, ent.Name())
					}
				}
			}
		}
	}
}

func TestContabilidadDoubleEntryInvariants(t *testing.T) {
	priv, pub, err := security.LoadCoreKeyPair("", "contabilidad-test-seed", false)
	if err != nil {
		t.Fatal(err)
	}
	s2sKey := "test-s2s-secret"
	svc, err := backend.NewService(
		config.ServiceConfig{CommonConfig: config.CommonConfig{S2SSharedKey: s2sKey}},
		pub,
		security.NewReplayGuard(1024),
		nil,
	)
	if err != nil {
		t.Fatal(err)
	}
	defer svc.Close()

	signReq := func(method, path string, body any) *http.Request {
		var buf bytes.Buffer
		if body != nil {
			_ = json.NewEncoder(&buf).Encode(body)
		}
		req := httptest.NewRequest(method, path, &buf)
		tok, err := security.SignPassport(priv, security.PassportClaims{
			TenantID:       "t-1",
			DBName:         "db_contab_test",
			Username:       "contador",
			Role:           "admin",
			Audience:       "ms-contabilidad",
			ActiveServices: []string{"ms-contabilidad"},
			ActiveModules:  []string{"comprobantes_puc"},
			Nonce:          money.NewID("jti"),
		}, time.Minute)
		if err != nil {
			t.Fatal(err)
		}
		req.Header.Set(security.PassportHeader, tok)
		req.Header.Set(security.S2SKeyHeader, s2sKey)
		return req
	}

	// Duplicate PUC code -> 409 Conflict
	w := httptest.NewRecorder()
	svc.Handler().ServeHTTP(w, signReq(http.MethodPost, "/api/v1/contabilidad/puc", map[string]any{
		"code":     "110505",
		"name":     "Caja Duplicada",
		"category": "Activo",
	}))
	if w.Code != http.StatusConflict {
		t.Fatalf("expected 409 duplicate PUC code, got %d %s", w.Code, w.Body.String())
	}

	// Same debit and credit account -> 400 with exact double-entry message
	w = httptest.NewRecorder()
	svc.Handler().ServeHTTP(w, signReq(http.MethodPost, "/api/v1/contabilidad/vouchers", map[string]any{
		"debitAccountId":  "puc-110505",
		"creditAccountId": "puc-110505",
		"concept":         "Asiento inválido",
		"amount":          250000,
	}))
	if w.Code != http.StatusBadRequest || !strings.Contains(w.Body.String(), "La cuenta débito y la cuenta crédito deben ser distintas para cumplir partida doble") {
		t.Fatalf("expected 400 double-entry message, got %d %s", w.Code, w.Body.String())
	}

	// Valid double-entry voucher -> 201
	w = httptest.NewRecorder()
	svc.Handler().ServeHTTP(w, signReq(http.MethodPost, "/api/v1/contabilidad/vouchers", map[string]any{
		"debitAccountId":  "puc-513530",
		"creditAccountId": "puc-110505",
		"concept":         "Pago energía eléctrica",
		"amount":          320000,
	}))
	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 voucher, got %d %s", w.Code, w.Body.String())
	}
	var voucherOut struct {
		Voucher struct {
			Code string `json:"code"`
		} `json:"voucher"`
	}
	_ = json.Unmarshal(w.Body.Bytes(), &voucherOut)
	if voucherOut.Voucher.Code != "CMP-1" {
		t.Fatalf("expected first voucher CMP-1 on a clean tenant, got %q", voucherOut.Voucher.Code)
	}
}

func TestCompoundVouchersTaxEnginesAndPeriodLock(t *testing.T) {
	priv, pub, err := security.LoadCoreKeyPair("", "contabilidad-suite-seed", false)
	if err != nil {
		t.Fatal(err)
	}
	s2sKey := "test-s2s-secret"
	svc, err := backend.NewService(
		config.ServiceConfig{CommonConfig: config.CommonConfig{S2SSharedKey: s2sKey}},
		pub,
		security.NewReplayGuard(1024),
		nil,
	)
	if err != nil {
		t.Fatal(err)
	}
	defer svc.Close()

	signReq := func(method, path string, body any) *http.Request {
		var buf bytes.Buffer
		if body != nil {
			_ = json.NewEncoder(&buf).Encode(body)
		}
		req := httptest.NewRequest(method, path, &buf)
		tok, err := security.SignPassport(priv, security.PassportClaims{
			TenantID:       "t-2",
			DBName:         "db_contab_forense",
			Username:       "revisor.fiscal",
			Role:           "admin",
			Audience:       "ms-contabilidad",
			ActiveServices: []string{"ms-contabilidad"},
			ActiveModules:  domain.AllAccountingModules(),
			Nonce:          money.NewID("jti"),
		}, time.Minute)
		if err != nil {
			t.Fatal(err)
		}
		req.Header.Set(security.PassportHeader, tok)
		req.Header.Set(security.S2SKeyHeader, s2sKey)
		return req
	}

	// 1. Unbalanced multi-line compound voucher -> 400
	w := httptest.NewRecorder()
	svc.Handler().ServeHTTP(w, signReq(http.MethodPost, "/api/v1/contabilidad/vouchers", map[string]any{
		"voucherType": "CC",
		"periodYm":    "2026-11",
		"concept":     "Asiento descuadrado",
		"lines": []map[string]any{
			{"accountId": "511025", "debit": 1000000, "credit": 0},
			{"accountId": "236515", "debit": 0, "credit": 110000},
			{"accountId": "233525", "debit": 0, "credit": 800000},
		},
	}))
	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 on unbalanced multi-line voucher, got %d %s", w.Code, w.Body.String())
	}

	// 2. Balanced 4-line compound voucher with IVA + Retefuente -> 201
	w = httptest.NewRecorder()
	svc.Handler().ServeHTTP(w, signReq(http.MethodPost, "/api/v1/contabilidad/vouchers", map[string]any{
		"voucherType":    "CC",
		"costCenter":     "Administración",
		"periodYm":       "2026-11",
		"thirdPartyName": "Auditoría Integral S.A.S.",
		"thirdPartyNit":  "800197268",
		"concept":        "Causación honorarios revisoría con IVA 19% y Retefuente 11%",
		"lines": []map[string]any{
			{"accountId": "511025", "debit": 2000000, "credit": 0},
			{"accountId": "240810", "debit": 380000, "credit": 0},
			{"accountId": "236515", "debit": 0, "credit": 220000},
			{"accountId": "233525", "debit": 0, "credit": 2160000},
		},
	}))
	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 compound voucher, got %d %s", w.Code, w.Body.String())
	}

	// 3. Close period 2026-11 and verify posting into closed period returns 409
	w = httptest.NewRecorder()
	svc.Handler().ServeHTTP(w, signReq(http.MethodPost, "/api/v1/contabilidad/periods/close", map[string]any{
		"periodYm": "2026-11",
		"notes":    "Cierre mensual auditado",
	}))
	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 closing period, got %d %s", w.Code, w.Body.String())
	}

	w = httptest.NewRecorder()
	svc.Handler().ServeHTTP(w, signReq(http.MethodPost, "/api/v1/contabilidad/vouchers", map[string]any{
		"periodYm":        "2026-11",
		"debitAccountId":  "puc-513530",
		"creditAccountId": "puc-110505",
		"concept":         "Intento en periodo cerrado",
		"amount":          100000,
	}))
	if w.Code != http.StatusConflict {
		t.Fatalf("expected 409 posting into closed period, got %d %s", w.Code, w.Body.String())
	}

	// 4. NIT Modulo 11 validation (800197268 -> DV 4)
	w = httptest.NewRecorder()
	svc.Handler().ServeHTTP(w, signReq(http.MethodGet, "/api/v1/contabilidad/nit/validate?nit=800197268-4", nil))
	if w.Code != http.StatusOK || !strings.Contains(w.Body.String(), `"valid":true`) {
		t.Fatalf("expected valid DIAN NIT 800197268-4, got %d %s", w.Code, w.Body.String())
	}

	// 5. UGPP Ley 1393 40% Cap Audit
	w = httptest.NewRecorder()
	svc.Handler().ServeHTTP(w, signReq(http.MethodPost, "/api/v1/contabilidad/ugpp/audit", map[string]any{
		"periodYm":        "2026-12",
		"applyArt114Exon": true,
		"employees": []map[string]any{
			{
				"employeeName": "Carlos Mejía",
				"docNumber":    "71789123",
				"baseSalary":   2000000,
				"nonSalaryPay": 2000000, // 50% > 40% cap (cap=1,600,000 -> excess=400,000)
			},
		},
	}))
	if w.Code != http.StatusOK || !strings.Contains(w.Body.String(), `"excessOver40":400000`) {
		t.Fatalf("expected UGPP excessOver40=400000, got %d %s", w.Code, w.Body.String())
	}

	// 6. Ordinary vs RST Ley 2277 Simulation & DIAN Sanctions Art. 641 + 10 UVT minimum floor
	w = httptest.NewRecorder()
	svc.Handler().ServeHTTP(w, signReq(http.MethodPost, "/api/v1/contabilidad/tax-planning/rst", map[string]any{
		"activityGroup":          "GRUPO_2",
		"annualGrossIncome":      350000000,
		"annualCostsAndExpenses": 150000000,
		"annualEmployerPension":  8000000,
		"icaRatePerMil":          9.66,
	}))
	if w.Code != http.StatusOK || !strings.Contains(w.Body.String(), "RÉGIMEN SIMPLE") {
		t.Fatalf("expected RST recommendation, got %d %s", w.Code, w.Body.String())
	}

	w = httptest.NewRecorder()
	svc.Handler().ServeHTTP(w, signReq(http.MethodPost, "/api/v1/contabilidad/sanctions/calculate", map[string]any{
		"sanctionType": "EXTEMPORANEIDAD_VOLUNTARIA",
		"taxAmountDue": 100000,
		"monthsLate":   1,
		"art640Factor": 0.5,
		"uvtValue":     49799,
	}))
	if w.Code != http.StatusOK || !strings.Contains(w.Body.String(), `"minimumFloorApplied":true`) {
		t.Fatalf("expected 10 UVT minimum sanction floor to apply, got %d %s", w.Code, w.Body.String())
	}

	// 7. Create Retention + Exogena 1001 aggregation check via GET /all
	w = httptest.NewRecorder()
	svc.Handler().ServeHTTP(w, signReq(http.MethodPost, "/api/v1/contabilidad/retentions", map[string]any{
		"taxKind":        "RETEFUENTE",
		"conceptCode":    "5002",
		"conceptName":    "Honorarios 11%",
		"thirdPartyName": "Auditoría Integral S.A.S.",
		"thirdPartyNit":  "800197268",
		"daneCode":       "05001",
		"periodYm":       "2026-12",
		"baseAmount":     2000000,
		"ratePct":        11,
	}))
	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 retention, got %d %s", w.Code, w.Body.String())
	}

	w = httptest.NewRecorder()
	svc.Handler().ServeHTTP(w, signReq(http.MethodGet, "/api/v1/contabilidad/all", nil))
	if w.Code != http.StatusOK || !strings.Contains(w.Body.String(), `"trialBalanceSquared":true`) {
		t.Fatalf("expected squared trial balance in GET /all, got %d %s", w.Code, w.Body.String())
	}
}
