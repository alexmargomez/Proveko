package application

import (
	"context"
	"ms-core/internal/domain"
	"ms-core/internal/platform/apperr"
	"ms-core/internal/platform/authguard"
	"ms-core/internal/platform/licensegate"
	"strings"
)

func (s *CoreService) ResolveLiveSession(ctx context.Context, tc authguard.TenantContext) (authguard.TenantContext, *domain.Tenant, error) {
	if strings.TrimSpace(tc.ChallengePurpose) != "" {
		return tc, nil, apperr.Unauthorized("Debes completar la verificación 2FA para acceder")
	}

	isPlatform := tc.Plane == domain.PlanePlatform || (tc.Plane == "" && tc.Role == domain.RoleSuperAdmin)
	if isPlatform {
		tc.Plane = domain.PlanePlatform
		if s.staffRepo != nil && strings.TrimSpace(tc.UserID) != "" {
			pu, err := s.staffRepo.GetPlatformUserByID(ctx, tc.UserID)
			if err != nil {
				if !strings.EqualFold(tc.Username, s.superEmail) {
					return tc, nil, apperr.Unauthorized("Sesión de operador inválida o revocada")
				}
			} else {
				if strings.EqualFold(strings.TrimSpace(pu.Status), "SUSPENDED") {
					return tc, nil, apperr.Forbidden("Tu cuenta de operador interno ha sido suspendida")
				}
				if tc.SessionVersion > 0 && pu.SessionVersion > tc.SessionVersion {
					return tc, nil, apperr.Unauthorized("Sesión revocada por seguridad; inicia sesión nuevamente")
				}
				role, rErr := s.staffRepo.GetPlatformRole(ctx, pu.RoleKey)
				if rErr != nil {
					return tc, nil, apperr.Forbidden("El rol de plataforma asignado ya no existe")
				}
				tc.UserID = pu.UserID
				tc.Username = pu.Email
				tc.FullName = pu.FullName
				tc.Role = platformJWTCompatRole(role.RoleKey)
				tc.InternalRole = role.RoleKey
				tc.PlatformRole = role.RoleKey
				tc.PlatformPermissions = role.Permissions
				tc.AllowedTenants = pu.AllowedTenants
				tc.RequireDataReason = role.RequireDataReason
				tc.SessionVersion = pu.SessionVersion
			}
		} else if tc.Role == domain.RoleSuperAdmin {
			tc.PlatformRole = domain.PlatformRoleSuperAdmin
			tc.PlatformPermissions = []string{"*"}
			tc.AllowedTenants = []string{"*"}
		}

		var liveTenant *domain.Tenant
		if strings.TrimSpace(tc.TenantID) != "" {
			if ten, err := s.GetTenant(ctx, tc.TenantID); err == nil && ten != nil {
				liveTenant = ten
			}
		}
		if liveTenant == nil {
			liveTenant, _ = s.defaultSuperAdminTenant(ctx)
		}
		if liveTenant != nil {
			tc.TenantID = liveTenant.TenantID
			tc.DBName = liveTenant.DBName
			tc.IsDemo = liveTenant.IsDemo
			if tc.Impersonating {
				tc.IsCompanyAdmin = tc.ImpersonationMode == "readwrite"
			} else {
				tc.IsCompanyAdmin = tc.PlatformRole == domain.PlatformRoleSuperAdmin
			}
			tc.ActiveServices = liveTenant.ActiveServices
			tc.ActiveModules = liveTenant.ActiveModules
			tc.ActiveSubmodules = liveTenant.ActiveSubmodules
			tc.ActiveFeatures = liveTenant.ActiveFeatures
		}
		return tc, liveTenant, nil
	}

	tc.Plane = domain.PlaneTenant
	liveTenant, err := s.GetTenant(ctx, tc.TenantID)
	if err != nil {
		return tc, nil, apperr.Unauthorized("Empresa asociada a la sesión no encontrada")
	}
	if strings.EqualFold(strings.TrimSpace(liveTenant.Status), "SUSPENDED") {
		return tc, nil, apperr.Forbidden("La suscripción de esta empresa se encuentra suspendida")
	}
	if liveTenant.MaintenanceMode {
		msg := strings.TrimSpace(liveTenant.MaintenanceMessage)
		if msg == "" {
			msg = "Tu empresa se encuentra en ventana de mantenimiento programado. Intenta nuevamente en unos minutos."
		}
		return tc, nil, apperr.Forbidden(msg)
	}
	tokenTenantVer := tc.TenantSessionVersion
	if tokenTenantVer <= 0 {
		tokenTenantVer = 1
	}
	if liveTenant.SessionVersion > tokenTenantVer {
		return tc, nil, apperr.Unauthorized("Sesión revocada por el administrador de plataforma; inicia sesión nuevamente")
	}

	tc.DBName = liveTenant.DBName
	if liveTenant.IsDemo {
		tc.IsDemo = true
	}

	cat := s.catalog.Catalog()

	// Demo visitor sessions NEVER touch tenant_users and validate strictly against OfficialRoleTemplates
	if strings.HasPrefix(tc.UserID, "demo_visitor_") || (tc.IsDemo && !strings.EqualFold(tc.Username, liveTenant.AdminUsername)) {
		roleKey := tc.InternalRole
		if roleKey == "" {
			roleKey = "admin_empresa"
		}
		tpl, ok := findRoleTemplate(roleKey)
		if !ok {
			return tc, nil, apperr.Unauthorized("Rol de sesión demo inválido")
		}
		tc.IsDemo = true
		tc.IsCompanyAdmin = tpl.IsCompanyAdmin
		if tpl.IsCompanyAdmin {
			tc.ActiveServices = liveTenant.ActiveServices
			tc.ActiveModules = liveTenant.ActiveModules
			tc.ActiveSubmodules = liveTenant.ActiveSubmodules
			tc.ActiveFeatures = liveTenant.ActiveFeatures
		} else {
			eff := domain.ComputeEffectiveLicense(liveTenant, &domain.TenantUser{
				InternalRole:    tpl.RoleKey,
				IsCompanyAdmin:  false,
				AllowedServices: tpl.RecommendedServices,
				AllowedModules:  tpl.RecommendedModules,
			}, tc.Role, cat)
			tc.ActiveServices = eff.ActiveServices
			tc.ActiveModules = eff.ActiveModules
			tc.ActiveSubmodules = eff.ActiveSubmodules
			tc.ActiveFeatures = eff.ActiveFeatures
		}
		return tc, liveTenant, nil
	}

	// Fail-Closed resolution for real tenant users
	if tc.UserID != "" {
		liveUser, uErr := s.getCachedUser(ctx, tc.TenantID, tc.UserID)
		if uErr != nil && !apperr.IsKind(uErr, apperr.KindNotFound) {
			return tc, nil, apperr.Internal("No fue posible verificar la vigencia de la cuenta de usuario")
		}
		if liveUser != nil {
			if liveUser.TenantID != tc.TenantID {
				return tc, nil, apperr.Unauthorized("Identidad de usuario no corresponde a la empresa activa")
			}
			if strings.EqualFold(strings.TrimSpace(liveUser.Status), "SUSPENDED") {
				return tc, nil, apperr.Forbidden("Tu cuenta de usuario se encuentra suspendida")
			}
			if tc.SessionVersion > 0 && liveUser.SessionVersion > tc.SessionVersion {
				return tc, nil, apperr.Unauthorized("Tu sesión fue revocada; inicia sesión nuevamente")
			}
			tc.UserID = liveUser.UserID
			tc.FullName = liveUser.FullName
			tc.InternalRole = liveUser.InternalRole
			tc.IsCompanyAdmin = liveUser.IsCompanyAdmin
			eff := domain.ComputeEffectiveLicense(liveTenant, liveUser, tc.Role, cat)
			tc.ActiveServices = eff.ActiveServices
			tc.ActiveModules = eff.ActiveModules
			tc.ActiveSubmodules = eff.ActiveSubmodules
			tc.ActiveFeatures = eff.ActiveFeatures
			return tc, liveTenant, nil
		}
		// UserID was NOT found in tenant_users: ONLY allow if this is the unmigrated root owner row itself
		if tc.UserID == "usr_"+liveTenant.TenantID && strings.EqualFold(tc.Username, liveTenant.AdminUsername) {
			tc.IsCompanyAdmin = true
			tc.InternalRole = "admin_empresa"
			tc.ActiveServices = liveTenant.ActiveServices
			tc.ActiveModules = liveTenant.ActiveModules
			tc.ActiveSubmodules = liveTenant.ActiveSubmodules
			tc.ActiveFeatures = liveTenant.ActiveFeatures
			return tc, liveTenant, nil
		}
		return tc, nil, apperr.Unauthorized("Sesión revocada: la cuenta de usuario ya no se encuentra activa")
	}

	// Legacy token without UserID: must match root AdminUsername or a user belonging strictly to tc.TenantID
	if strings.EqualFold(tc.Username, liveTenant.AdminUsername) {
		tc.UserID = "usr_" + liveTenant.TenantID
		tc.IsCompanyAdmin = true
		tc.InternalRole = "admin_empresa"
		tc.ActiveServices = liveTenant.ActiveServices
		tc.ActiveModules = liveTenant.ActiveModules
		tc.ActiveSubmodules = liveTenant.ActiveSubmodules
		tc.ActiveFeatures = liveTenant.ActiveFeatures
		return tc, liveTenant, nil
	}

	liveUser, uErr := s.repo.GetUserByUsername(ctx, tc.Username)
	if uErr != nil {
		if apperr.IsKind(uErr, apperr.KindNotFound) {
			return tc, nil, apperr.Unauthorized("Sesión revocada: usuario no encontrado")
		}
		return tc, nil, apperr.Internal("Error verificando sesión de usuario")
	}
	if liveUser == nil || liveUser.TenantID != tc.TenantID {
		return tc, nil, apperr.Unauthorized("Sesión inválida para la empresa solicitada")
	}
	if strings.EqualFold(strings.TrimSpace(liveUser.Status), "SUSPENDED") {
		return tc, nil, apperr.Forbidden("Tu cuenta de usuario se encuentra suspendida")
	}
	if tc.SessionVersion > 0 && liveUser.SessionVersion > tc.SessionVersion {
		return tc, nil, apperr.Unauthorized("Tu sesión fue revocada; inicia sesión nuevamente")
	}
	tc.UserID = liveUser.UserID
	tc.FullName = liveUser.FullName
	tc.InternalRole = liveUser.InternalRole
	tc.IsCompanyAdmin = liveUser.IsCompanyAdmin
	eff := domain.ComputeEffectiveLicense(liveTenant, liveUser, tc.Role, cat)
	tc.ActiveServices = eff.ActiveServices
	tc.ActiveModules = eff.ActiveModules
	tc.ActiveSubmodules = eff.ActiveSubmodules
	tc.ActiveFeatures = eff.ActiveFeatures
	return tc, liveTenant, nil
}

func (s *CoreService) Bootstrap(ctx context.Context, tc authguard.TenantContext) (BootstrapOutput, error) {
	if strings.TrimSpace(tc.TenantID) == "" && tc.Plane != domain.PlanePlatform && tc.Role != domain.RoleSuperAdmin {
		return BootstrapOutput{}, apperr.Unauthorized("Sesión no autenticada")
	}
	resolvedTC, companyTenant, err := s.ResolveLiveSession(ctx, tc)
	if err != nil {
		return BootstrapOutput{}, err
	}

	var effTenant *domain.Tenant
	var exposedCompanyTenant *domain.Tenant
	if companyTenant != nil {
		effTenant = companyTenant.Clone()
		effTenant.ActiveServices = resolvedTC.ActiveServices
		effTenant.ActiveModules = resolvedTC.ActiveModules
		effTenant.ActiveSubmodules = resolvedTC.ActiveSubmodules
		effTenant.ActiveFeatures = resolvedTC.ActiveFeatures
		if resolvedTC.IsDemo {
			effTenant.IsDemo = true
		}
		if resolvedTC.IsCompanyAdmin || resolvedTC.Role == domain.RoleSuperAdmin || resolvedTC.Plane == domain.PlanePlatform {
			exposedCompanyTenant = companyTenant.Clone()
		} else {
			effTenant.MonthlyCop = 0
			effTenant.PaymentStatus = ""
		}
	}

	var tenantsList []*domain.Tenant
	if resolvedTC.Plane == domain.PlanePlatform || resolvedTC.Role == domain.RoleSuperAdmin {
		allTenants, listErr := s.repo.List(ctx)
		if listErr != nil {
			return BootstrapOutput{}, listErr
		}
		for _, t := range allTenants {
			if domain.CanAccessTenant(resolvedTC.AllowedTenants, t.TenantID) {
				tenantsList = append(tenantsList, t)
			}
		}
		if tenantsList == nil {
			tenantsList = []*domain.Tenant{}
		}
	} else if effTenant != nil {
		tenantsList = []*domain.Tenant{effTenant.Clone()}
	}

	cat := s.catalog.Catalog()
	fullName := resolvedTC.FullName
	if fullName == "" {
		fullName = resolvedTC.Username
	}
	internalRole := resolvedTC.InternalRole
	if internalRole == "" {
		internalRole = "admin_empresa"
	}
	plane := resolvedTC.Plane
	if plane == "" {
		plane = domain.PlaneTenant
	}

	return BootstrapOutput{
		Plane:         plane,
		Catalog:       cat,
		Tenant:        effTenant,
		CompanyTenant: exposedCompanyTenant,
		Tenants:       tenantsList,
		UserRole:      resolvedTC.Role,
		UserProfile: UserProfileDTO{
			Plane:               plane,
			UserID:              resolvedTC.UserID,
			Username:            resolvedTC.Username,
			FullName:            fullName,
			InternalRole:        internalRole,
			IsCompanyAdmin:      resolvedTC.IsCompanyAdmin,
			IsDemo:              resolvedTC.IsDemo,
			PlatformRole:        resolvedTC.PlatformRole,
			PlatformPermissions: resolvedTC.PlatformPermissions,
			AllowedTenants:      resolvedTC.AllowedTenants,
			RequireDataReason:   resolvedTC.RequireDataReason,
			Impersonating:       resolvedTC.Impersonating,
			ImpersonationMode:   resolvedTC.ImpersonationMode,
			ImpersonationReason: resolvedTC.ImpersonationReason,
		},
		Presets:       domain.OfficialBusinessPresets(cat),
		Pricing:       domain.DefaultPricingMatrixCOP(),
		RoleTemplates: domain.OfficialRoleTemplates(),
	}, nil
}

func (s *CoreService) UpdateSubscriptions(ctx context.Context, callerRole, targetTenantID string, svcs, mods, submods, feats []string) (*domain.Tenant, error) {
	if callerRole != domain.RoleSuperAdmin {
		return nil, apperr.Forbidden("Solo el administrador global de plataforma puede modificar licencias maestras")
	}
	cleanID := strings.TrimSpace(targetTenantID)
	cat := s.catalog.Catalog()
	dedupSvcs := dedupeStrings(svcs)
	dedupMods := dedupeStrings(mods)
	resolvedSubmods := dedupeStrings(resolveMissingSubmodulesIfNil(cat, dedupSvcs, dedupMods, submods))
	dedupFeats := dedupeStrings(feats)
	if err := licensegate.ValidateSubscriptionState4(cat, dedupSvcs, dedupMods, resolvedSubmods, dedupFeats); err != nil {
		return nil, err
	}
	ten, err := s.repo.GetByID(ctx, cleanID)
	if err != nil {
		return nil, err
	}
	updated := ten.Clone()
	updated.ActiveServices = dedupSvcs
	updated.ActiveModules = dedupMods
	updated.ActiveSubmodules = resolvedSubmods
	updated.ActiveFeatures = dedupFeats
	updated.MonthlyCop = domain.CalculateSubscriptionCop(cat, updated.BusinessPreset, updated.ActiveServices)
	if err := s.repo.UpdateSubscriptions(ctx, updated); err != nil {
		return nil, err
	}
	s.invalidateTenantCache(cleanID)
	return updated.Clone(), nil
}

func (s *CoreService) SetTenantStatus(ctx context.Context, callerRole, targetTenantID, rawStatus string) (*domain.Tenant, error) {
	if callerRole != domain.RoleSuperAdmin {
		return nil, apperr.Forbidden("Solo el administrador global de plataforma puede suspender o reactivar empresas")
	}
	cleanID := strings.TrimSpace(targetTenantID)
	if cleanID == "" {
		return nil, apperr.Validation("Identificador de empresa requerido")
	}
	normStatus := strings.ToUpper(strings.TrimSpace(rawStatus))
	if normStatus != "ACTIVE" && normStatus != "SUSPENDED" {
		return nil, apperr.Validation("Estado inválido: debe ser ACTIVE o SUSPENDED")
	}
	if err := s.repo.UpdateStatus(ctx, cleanID, normStatus); err != nil {
		return nil, err
	}
	s.invalidateTenantCache(cleanID)
	return s.GetTenant(ctx, cleanID)
}

func (s *CoreService) Impersonate(ctx context.Context, callerRole, targetTenantID string) (*domain.Tenant, error) {
	if callerRole != domain.RoleSuperAdmin {
		return nil, apperr.Forbidden("Cambio de empresa permitido únicamente para superadministradores")
	}
	cleanID := strings.TrimSpace(targetTenantID)
	ten, err := s.repo.GetByID(ctx, cleanID)
	if err != nil {
		return nil, err
	}
	if strings.EqualFold(strings.TrimSpace(ten.Status), "SUSPENDED") {
		return nil, apperr.Forbidden("No es posible abrir la estación operativa de una empresa suspendida; reactívala primero")
	}
	s.invalidateTenantCache(cleanID)
	return ten.Clone(), nil
}
