package application

import (
	"context"
	"ms-core/internal/domain"
	"ms-core/internal/platform/apperr"
	"ms-core/internal/platform/authguard"
	"ms-core/internal/platform/licensegate"
	"strings"
	"sync"
	"time"
)

const tenantCacheTTL = 2 * time.Second

type cachedTenant struct {
	tenant    *domain.Tenant
	gen       uint64
	expiresAt time.Time
}

type cachedUser struct {
	user      *domain.TenantUser
	expiresAt time.Time
}

type UserProfileDTO struct {
	Plane               string   `json:"plane"`
	UserID              string   `json:"userId"`
	Username            string   `json:"username"`
	FullName            string   `json:"fullName"`
	InternalRole        string   `json:"internalRole"`
	IsCompanyAdmin      bool     `json:"isCompanyAdmin"`
	IsDemo              bool     `json:"isDemo"`
	PlatformRole        string   `json:"platformRole,omitempty"`
	PlatformPermissions []string `json:"platformPermissions,omitempty"`
	AllowedTenants      []string `json:"allowedTenants,omitempty"`
	RequireDataReason   bool     `json:"requireDataReason,omitempty"`
	Impersonating       bool     `json:"impersonating,omitempty"`
	ImpersonationMode   string   `json:"impersonationMode,omitempty"`
	ImpersonationReason string   `json:"impersonationReason,omitempty"`
}

type PublicCatalogOutput struct {
	Catalog       []licensegate.ServiceManifest `json:"catalog"`
	Presets       []domain.BusinessPresetSpec   `json:"presets"`
	Pricing       domain.PricingMatrixCOP       `json:"pricing"`
	RoleTemplates []domain.RoleTemplateSpec     `json:"roleTemplates"`
}

type BootstrapOutput struct {
	Plane         string                        `json:"plane"`
	Catalog       []licensegate.ServiceManifest `json:"catalog"`
	Tenant        *domain.Tenant                `json:"tenant"`
	CompanyTenant *domain.Tenant                `json:"companyTenant,omitempty"`
	Tenants       []*domain.Tenant              `json:"tenants"`
	UserRole      string                        `json:"userRole"`
	UserProfile   UserProfileDTO                `json:"userProfile"`
	Presets       []domain.BusinessPresetSpec   `json:"presets"`
	Pricing       domain.PricingMatrixCOP       `json:"pricing"`
	RoleTemplates []domain.RoleTemplateSpec     `json:"roleTemplates"`
}

type AuthOutput struct {
	Plane                string
	Tenant               *domain.Tenant
	CompanyTenant        *domain.Tenant
	UserID               string
	Role                 string
	InternalRole         string
	Username             string
	FullName             string
	IsCompanyAdmin       bool
	IsDemo               bool
	SessionVersion       int
	TenantSessionVersion int
	PlatformRole         string
	PlatformPermissions  []string
	AllowedTenants       []string
	RequireDataReason    bool
	Impersonating        bool
	ImpersonationMode    string
	ImpersonationReason  string
	RequiresTOTP         bool
	RequiresTOTPSetup    bool
	TOTPSetupSecret      string
	TOTPSetupURI         string
	SessionTTL           time.Duration
}

type CoreService struct {
	repo          domain.TenantRepository
	staffRepo     domain.PlatformStaffRepository
	provisioner   domain.DatabaseProvisioner
	catalog       domain.CatalogProvider
	vault         domain.SecretVault
	superEmail    string
	superPassHash string
	demoSeedMu    sync.Mutex
	cacheMu       sync.RWMutex
	cacheGen      uint64
	tenantCache   map[string]cachedTenant
	userCache     map[string]cachedUser
}

func NewCoreService(
	repo domain.TenantRepository,
	provisioner domain.DatabaseProvisioner,
	catalog domain.CatalogProvider,
	vault domain.SecretVault,
	superEmail string,
	superPassword string,
) (*CoreService, error) {
	normSuper := strings.ToLower(strings.TrimSpace(superEmail))
	if normSuper == "" {
		normSuper = "superadmin@plataforma.local"
	}
	hash, err := authguard.HashPassword(superPassword)
	if err != nil {
		return nil, err
	}
	var staffRepo domain.PlatformStaffRepository
	if sr, ok := repo.(domain.PlatformStaffRepository); ok {
		staffRepo = sr
	}
	return &CoreService{
		repo:          repo,
		staffRepo:     staffRepo,
		provisioner:   provisioner,
		catalog:       catalog,
		vault:         vault,
		superEmail:    normSuper,
		superPassHash: hash,
		tenantCache:   make(map[string]cachedTenant),
		userCache:     make(map[string]cachedUser),
	}, nil
}

func (s *CoreService) invalidateTenantCache(tenantID string) {
	clean := strings.TrimSpace(tenantID)
	s.cacheMu.Lock()
	s.cacheGen++
	delete(s.tenantCache, clean)
	for k := range s.userCache {
		if strings.HasPrefix(k, clean+":") {
			delete(s.userCache, k)
		}
	}
	s.cacheMu.Unlock()
}

func (s *CoreService) invalidateUserCache(tenantID, userID string) {
	key := strings.TrimSpace(tenantID) + ":" + strings.TrimSpace(userID)
	s.cacheMu.Lock()
	s.cacheGen++
	delete(s.userCache, key)
	s.cacheMu.Unlock()
}

func (s *CoreService) getCachedUser(ctx context.Context, tenantID, userID string) (*domain.TenantUser, error) {
	cleanTen := strings.TrimSpace(tenantID)
	cleanUsr := strings.TrimSpace(userID)
	cacheKey := cleanTen + ":" + cleanUsr
	now := time.Now()

	s.cacheMu.RLock()
	genBefore := s.cacheGen
	if hit, ok := s.userCache[cacheKey]; ok && now.Before(hit.expiresAt) {
		cp := hit.user.Clone()
		s.cacheMu.RUnlock()
		return cp, nil
	}
	s.cacheMu.RUnlock()

	usr, err := s.repo.GetUserByID(ctx, cleanTen, cleanUsr)
	if err != nil {
		return nil, err
	}
	s.cacheMu.Lock()
	if s.cacheGen == genBefore {
		s.userCache[cacheKey] = cachedUser{
			user:      usr.Clone(),
			expiresAt: now.Add(tenantCacheTTL),
		}
	}
	s.cacheMu.Unlock()
	return usr.Clone(), nil
}

func (s *CoreService) SeedDemoTenant(ctx context.Context, demoPassword string) error {
	s.demoSeedMu.Lock()
	defer s.demoSeedMu.Unlock()

	existing, err := s.repo.GetByID(ctx, "demo-empresa")
	if err == nil && existing != nil {
		return nil
	}
	if strings.TrimSpace(demoPassword) == "" {
		demoPassword = "AdminPlataforma2026*"
	}
	_, err = s.createTenantInternal(ctx, domain.CreateTenantInput{
		TenantID:       "demo-empresa",
		CompanyName:    "Proveko Comercial & Servicios S.A.S.",
		Nit:            "901.482.190-4",
		AdminFullName:  "Gerencia Demostración",
		AdminUsername:  "admin@empresa.co",
		Password:       demoPassword,
		BusinessPreset: "full",
		IsDemo:         true,
	}, false)
	return err
}

func (s *CoreService) Catalog() []licensegate.ServiceManifest {
	return s.catalog.Catalog()
}

func (s *CoreService) PublicCatalog() PublicCatalogOutput {
	cat := s.catalog.Catalog()
	presets := domain.OfficialBusinessPresets(cat)
	pricing := domain.DefaultPricingMatrixCOP()
	filteredCat, filteredPresets, effectivePricing := s.applyCatalogOverrides(context.Background(), cat, presets, pricing)
	return PublicCatalogOutput{
		Catalog:       filteredCat,
		Presets:       filteredPresets,
		Pricing:       effectivePricing,
		RoleTemplates: domain.OfficialRoleTemplates(),
	}
}

func findRoleTemplate(roleKey string) (domain.RoleTemplateSpec, bool) {
	k := strings.ToLower(strings.TrimSpace(roleKey))
	for _, tpl := range domain.OfficialRoleTemplates() {
		if tpl.RoleKey == k {
			return tpl, true
		}
	}
	return domain.RoleTemplateSpec{}, false
}

func (s *CoreService) StartDemoSession(ctx context.Context, rolePreview string) (AuthOutput, error) {
	ten, err := s.repo.GetByID(ctx, "demo-empresa")
	if err != nil || ten == nil {
		if seedErr := s.SeedDemoTenant(ctx, "AdminPlataforma2026*"); seedErr != nil {
			return AuthOutput{}, seedErr
		}
		ten, err = s.repo.GetByID(ctx, "demo-empresa")
		if err != nil {
			return AuthOutput{}, err
		}
	}
	if strings.EqualFold(strings.TrimSpace(ten.Status), "SUSPENDED") {
		return AuthOutput{}, apperr.Forbidden("El entorno de demostración se encuentra temporalmente deshabilitado")
	}

	selectedRole := strings.ToLower(strings.TrimSpace(rolePreview))
	if selectedRole == "" {
		selectedRole = "admin_empresa"
	}
	tpl, ok := findRoleTemplate(selectedRole)
	if !ok {
		return AuthOutput{}, apperr.Validation("El rol de demostración solicitado no es válido")
	}

	cat := s.catalog.Catalog()
	effectiveTenant := ten.Clone()
	effectiveTenant.IsDemo = true
	isAdmin := tpl.IsCompanyAdmin
	fullName := "Demostración — " + tpl.DisplayName

	if !isAdmin {
		fakeUser := &domain.TenantUser{
			InternalRole:    tpl.RoleKey,
			IsCompanyAdmin:  false,
			AllowedServices: tpl.RecommendedServices,
			AllowedModules:  tpl.RecommendedModules,
		}
		eff := domain.ComputeEffectiveLicense(ten, fakeUser, domain.RoleCliente, cat)
		effectiveTenant.ActiveServices = eff.ActiveServices
		effectiveTenant.ActiveModules = eff.ActiveModules
		effectiveTenant.ActiveSubmodules = eff.ActiveSubmodules
		effectiveTenant.ActiveFeatures = eff.ActiveFeatures
		effectiveTenant.MonthlyCop = 0
	}

	var exposedCompany *domain.Tenant
	if isAdmin {
		exposedCompany = ten.Clone()
	}

	return AuthOutput{
		Plane:                domain.PlaneTenant,
		Tenant:               effectiveTenant,
		CompanyTenant:        exposedCompany,
		UserID:               "demo_visitor_" + selectedRole,
		Role:                 domain.RoleCliente,
		InternalRole:         selectedRole,
		Username:             "demo." + selectedRole + "@empresa.co",
		FullName:             fullName,
		IsCompanyAdmin:       isAdmin,
		IsDemo:               true,
		TenantSessionVersion: ten.SessionVersion,
	}, nil
}
