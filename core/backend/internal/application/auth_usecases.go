package application

import (
	"context"
	"ms-core/internal/domain"
	"ms-core/internal/platform/apperr"
	"ms-core/internal/platform/authguard"
	"ms-core/internal/platform/licensegate"
	"ms-core/internal/platform/money"
	"strings"
	"time"
)

func (s *CoreService) Authenticate(ctx context.Context, rawUsername, password string) (AuthOutput, error) {
	uLow := strings.ToLower(strings.TrimSpace(rawUsername))
	if uLow == "" || password == "" {
		return AuthOutput{}, apperr.Validation("Ingresa usuario y contraseña válidos")
	}

	if out, handled, err := s.authenticatePlatformUser(ctx, uLow, password); handled {
		return out, err
	}

	if uLow == s.superEmail {
		if !authguard.VerifyPassword(password, s.superPassHash) {
			return AuthOutput{}, apperr.Unauthorized("Credenciales de acceso inválidas")
		}
		ten, err := s.defaultSuperAdminTenant(ctx)
		if err != nil {
			return AuthOutput{}, err
		}
		return AuthOutput{
			Plane:               domain.PlanePlatform,
			Tenant:              ten,
			CompanyTenant:       ten.Clone(),
			UserID:              "usr_platform_superadmin",
			Role:                domain.RoleSuperAdmin,
			InternalRole:        "superadmin",
			Username:            uLow,
			FullName:            "SuperAdministrador Corporativo",
			IsCompanyAdmin:      true,
			PlatformRole:        domain.PlatformRoleSuperAdmin,
			PlatformPermissions: []string{"*"},
			AllowedTenants:      []string{"*"},
			SessionVersion:      1,
		}, nil
	}

	cat := s.catalog.Catalog()
	if usr, err := s.repo.GetUserByUsername(ctx, uLow); err == nil && usr != nil {
		if !authguard.VerifyPassword(password, usr.PasswordHash) {
			return AuthOutput{}, apperr.Unauthorized("Credenciales de acceso inválidas")
		}
		if strings.EqualFold(strings.TrimSpace(usr.Status), "SUSPENDED") {
			return AuthOutput{}, apperr.Forbidden("Tu cuenta de usuario ha sido suspendida por el administrador de la empresa")
		}
		ten, err := s.GetTenant(ctx, usr.TenantID)
		if err != nil {
			return AuthOutput{}, apperr.Unauthorized("Credenciales de acceso inválidas")
		}
		if strings.EqualFold(strings.TrimSpace(ten.Status), "SUSPENDED") {
			return AuthOutput{}, apperr.Forbidden("La suscripción de esta empresa se encuentra suspendida")
		}
		if ten.MaintenanceMode {
			msg := strings.TrimSpace(ten.MaintenanceMessage)
			if msg == "" {
				msg = "Tu empresa se encuentra en ventana de mantenimiento programado. Intenta nuevamente en unos minutos."
			}
			return AuthOutput{}, apperr.Forbidden(msg)
		}
		eff := domain.ComputeEffectiveLicense(ten, usr, domain.RoleCliente, cat)
		effTenant := ten.Clone()
		effTenant.ActiveServices = eff.ActiveServices
		effTenant.ActiveModules = eff.ActiveModules
		effTenant.ActiveSubmodules = eff.ActiveSubmodules
		effTenant.ActiveFeatures = eff.ActiveFeatures
		var exposedCompany *domain.Tenant
		if usr.IsCompanyAdmin {
			exposedCompany = ten.Clone()
		} else {
			effTenant.MonthlyCop = 0
			effTenant.PaymentStatus = ""
		}
		return AuthOutput{
			Plane:                domain.PlaneTenant,
			Tenant:               effTenant,
			CompanyTenant:        exposedCompany,
			UserID:               usr.UserID,
			Role:                 domain.RoleCliente,
			InternalRole:         usr.InternalRole,
			Username:             usr.Username,
			FullName:             usr.FullName,
			IsCompanyAdmin:       usr.IsCompanyAdmin,
			IsDemo:               ten.IsDemo,
			SessionVersion:       usr.SessionVersion,
			TenantSessionVersion: ten.SessionVersion,
		}, nil
	}

	ten, err := s.repo.GetByUsername(ctx, uLow)
	if err != nil {
		return AuthOutput{}, apperr.Unauthorized("Credenciales de acceso inválidas")
	}
	if !authguard.VerifyPassword(password, ten.PasswordHash) {
		return AuthOutput{}, apperr.Unauthorized("Credenciales de acceso inválidas")
	}
	if strings.EqualFold(strings.TrimSpace(ten.Status), "SUSPENDED") {
		return AuthOutput{}, apperr.Forbidden("La suscripción de esta empresa se encuentra suspendida")
	}
	if ten.MaintenanceMode {
		msg := strings.TrimSpace(ten.MaintenanceMessage)
		if msg == "" {
			msg = "Tu empresa se encuentra en ventana de mantenimiento programado. Intenta nuevamente en unos minutos."
		}
		return AuthOutput{}, apperr.Forbidden(msg)
	}
	role := ten.Role
	if role != domain.RoleSuperAdmin {
		role = domain.RoleCliente
	}
	return AuthOutput{
		Plane:                domain.PlaneTenant,
		Tenant:               ten.Clone(),
		CompanyTenant:        ten.Clone(),
		UserID:               "usr_" + ten.TenantID,
		Role:                 role,
		InternalRole:         "admin_empresa",
		Username:             ten.AdminUsername,
		FullName:             "Administrador " + ten.CompanyName,
		IsCompanyAdmin:       true,
		IsDemo:               ten.IsDemo,
		SessionVersion:       1,
		TenantSessionVersion: ten.SessionVersion,
	}, nil
}

func (s *CoreService) RegisterTenant(ctx context.Context, in domain.CreateTenantInput) (*domain.Tenant, error) {
	in.TenantID = ""
	in.IsDemo = false
	return s.createTenantInternal(ctx, in, true)
}

func (s *CoreService) createTenantInternal(ctx context.Context, in domain.CreateTenantInput, requireNewDB bool) (*domain.Tenant, error) {
	company := strings.TrimSpace(in.CompanyName)
	nit := strings.TrimSpace(in.Nit)
	adminUser := strings.ToLower(strings.TrimSpace(in.AdminUsername))
	if adminUser == "" {
		adminUser = strings.ToLower(strings.TrimSpace(in.AdminEmail))
	}
	if company == "" || nit == "" || adminUser == "" {
		return nil, apperr.Validation("Razón social, NIT y correo administrador son obligatorios")
	}
	if len(strings.TrimSpace(in.Password)) < 8 {
		return nil, apperr.Validation("La contraseña debe tener al menos 8 caracteres")
	}
	if adminUser == s.superEmail {
		return nil, apperr.Conflict("El correo ingresado está reservado por la plataforma")
	}
	if existing, err := s.repo.GetByUsername(ctx, adminUser); err == nil && existing != nil {
		return nil, apperr.Conflict("El correo administrador ya se encuentra registrado")
	}
	if existingUsr, err := s.repo.GetUserByUsername(ctx, adminUser); err == nil && existingUsr != nil {
		return nil, apperr.Conflict("El usuario administrador ya se encuentra registrado")
	}

	tID := strings.TrimSpace(in.TenantID)
	var dbName string
	if tID == "demo-empresa" && !requireNewDB {
		dbName = "db_demo_empresa"
	} else {
		tID = money.NewID("ten")
		dbName = buildCandidateDBName(company)
	}

	cat := s.catalog.Catalog()
	presetKey := strings.TrimSpace(in.BusinessPreset)
	if presetKey == "" {
		presetKey = strings.TrimSpace(in.Industry)
	}
	if presetKey == "" {
		presetKey = "comercio"
	}

	requestedSvcs := in.Services
	if len(requestedSvcs) == 0 {
		requestedSvcs = resolvePresetServices(cat, presetKey)
	}
	svcs, mods, submods, feats := normalizeDefaultSubscriptions(cat, requestedSvcs, in.Modules, in.Submodules, in.Features)
	if err := licensegate.ValidateSubscriptionState4(cat, svcs, mods, submods, feats); err != nil {
		return nil, err
	}

	if s.provisioner != nil {
		var err error
		dbName, err = s.provisioner.ProvisionTenantDatabase(ctx, dbName, requireNewDB)
		if err != nil {
			return nil, err
		}
	}

	passHash, err := authguard.HashPassword(in.Password)
	if err != nil {
		return nil, apperr.Internal("Error al procesar credenciales de seguridad")
	}
	var sealed domain.SealedEnvelope
	if s.vault != nil {
		sealed, err = s.vault.SealTenantDSN(tID, "postgres://tenant/"+dbName)
		if err != nil {
			return nil, apperr.Internal("Error al sellar bóveda criptográfica de la empresa")
		}
	}

	monthlyCop := domain.CalculateSubscriptionCop(cat, presetKey, svcs)
	rec := &domain.Tenant{
		ID:               tID,
		TenantID:         tID,
		CompanyName:      company,
		Nit:              nit,
		AdminUsername:    adminUser,
		PasswordHash:     passHash,
		Role:             domain.RoleCliente,
		DBName:           dbName,
		SealedDSN:        sealed,
		BusinessPreset:   presetKey,
		PaymentStatus:    "ACTIVA_VERIFICADA",
		MonthlyCop:       monthlyCop,
		MaxUsersAllowed:  15,
		IsDemo:           in.IsDemo,
		Status:           "ACTIVE",
		ActiveServices:   svcs,
		ActiveModules:    mods,
		ActiveSubmodules: submods,
		ActiveFeatures:   feats,
		CreatedAt:        time.Now().UTC().Format(time.RFC3339),
	}
	if err := s.repo.Create(ctx, rec); err != nil {
		return nil, err
	}
	if fullName := strings.TrimSpace(in.AdminFullName); fullName != "" {
		if rootUsr, err := s.repo.GetUserByID(ctx, tID, "usr_"+tID); err == nil && rootUsr != nil {
			rootUsr.FullName = fullName
			if uErr := s.repo.UpdateUser(ctx, rootUsr); uErr != nil {
				return nil, uErr
			}
		}
	}
	s.invalidateTenantCache(tID)
	return rec.Clone(), nil
}

func (s *CoreService) ProvisionTenantAsSuperAdmin(ctx context.Context, callerRole string, in domain.CreateTenantInput) (*domain.Tenant, error) {
	if callerRole != domain.RoleSuperAdmin {
		return nil, apperr.Forbidden("Solo el administrador global de plataforma puede aprovisionar empresas desde la consola corporativa")
	}
	in.TenantID = ""
	in.IsDemo = false
	return s.createTenantInternal(ctx, in, true)
}

func buildCandidateDBName(company string) string {
	var b strings.Builder
	for _, r := range strings.ToLower(strings.TrimSpace(company)) {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
		} else {
			b.WriteRune('_')
		}
	}
	slug := strings.Trim(b.String(), "_")
	for strings.Contains(slug, "__") {
		slug = strings.ReplaceAll(slug, "__", "_")
	}
	if slug == "" {
		slug = "empresa"
	}
	if len(slug) > 26 {
		slug = strings.Trim(slug[:26], "_")
	}
	suffix := money.NewID("")
	if len(suffix) > 6 {
		suffix = suffix[:6]
	}
	return "db_" + slug + "_" + suffix
}
