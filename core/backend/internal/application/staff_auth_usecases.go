package application

import (
	"context"
	"ms-core/internal/domain"
	"ms-core/internal/platform/apperr"
	"ms-core/internal/platform/authguard"
	"ms-core/internal/platform/money"
	"strings"
	"time"
)

func (s *CoreService) CreatePlatformUser(ctx context.Context, in domain.CreatePlatformUserInput) (*domain.PlatformUser, error) {
	if s.staffRepo == nil {
		return nil, apperr.Internal("Repositorio de personal interno no disponible")
	}
	email := strings.ToLower(strings.TrimSpace(in.Email))
	fullName := strings.TrimSpace(in.FullName)
	roleKey := strings.ToLower(strings.TrimSpace(in.RoleKey))
	if email == "" || !strings.Contains(email, "@") || fullName == "" || roleKey == "" {
		return nil, apperr.Validation("Correo válido, nombre completo y rol de plataforma son obligatorios")
	}
	if len(strings.TrimSpace(in.Password)) < 8 {
		return nil, apperr.Validation("La contraseña del operador debe tener al menos 8 caracteres")
	}
	if _, err := s.staffRepo.GetPlatformRole(ctx, roleKey); err != nil {
		return nil, apperr.Validation("El rol de plataforma seleccionado no existe")
	}
	passHash, err := authguard.HashPassword(in.Password)
	if err != nil {
		return nil, apperr.Internal("Error procesando contraseña del operador")
	}
	allowed := dedupeStrings(in.AllowedTenants)
	if len(allowed) == 0 {
		allowed = []string{"*"}
	}
	now := time.Now().UTC().Format(time.RFC3339)
	u := &domain.PlatformUser{
		UserID:         money.NewID("pusr"),
		Email:          email,
		FullName:       fullName,
		PasswordHash:   passHash,
		RoleKey:        roleKey,
		Status:         "ACTIVE",
		MFAEnabled:     false,
		MFARequired:    in.MFARequired,
		AllowedTenants: allowed,
		SessionVersion: 1,
		CreatedAt:      now,
		UpdatedAt:      now,
	}
	if err := s.staffRepo.CreatePlatformUser(ctx, u); err != nil {
		return nil, err
	}
	return u.Clone(), nil
}

func (s *CoreService) UpdatePlatformUser(ctx context.Context, userID string, in domain.UpdatePlatformUserInput) (*domain.PlatformUser, error) {
	if s.staffRepo == nil {
		return nil, apperr.Internal("Repositorio de personal interno no disponible")
	}
	existing, err := s.staffRepo.GetPlatformUserByID(ctx, userID)
	if err != nil {
		return nil, err
	}
	if name := strings.TrimSpace(in.FullName); name != "" {
		existing.FullName = name
	}
	if roleKey := strings.ToLower(strings.TrimSpace(in.RoleKey)); roleKey != "" {
		if existing.UserID == "usr_platform_superadmin" && roleKey != domain.PlatformRoleSuperAdmin {
			return nil, apperr.Validation("No es posible degradar el rol del SuperAdministrador principal")
		}
		if _, err := s.staffRepo.GetPlatformRole(ctx, roleKey); err != nil {
			return nil, apperr.Validation("El rol de plataforma seleccionado no existe")
		}
		existing.RoleKey = roleKey
	}
	if st := strings.ToUpper(strings.TrimSpace(in.Status)); st != "" {
		if st != "ACTIVE" && st != "SUSPENDED" {
			return nil, apperr.Validation("Estado inválido: debe ser ACTIVE o SUSPENDED")
		}
		if existing.UserID == "usr_platform_superadmin" && st == "SUSPENDED" {
			return nil, apperr.Validation("No es posible suspender al SuperAdministrador principal")
		}
		existing.Status = st
	}
	if strings.TrimSpace(in.Password) != "" {
		if len(strings.TrimSpace(in.Password)) < 8 {
			return nil, apperr.Validation("La contraseña debe tener al menos 8 caracteres")
		}
		hash, err := authguard.HashPassword(in.Password)
		if err != nil {
			return nil, apperr.Internal("Error procesando contraseña")
		}
		existing.PasswordHash = hash
		existing.SessionVersion++
	}
	if in.MFARequired != nil {
		existing.MFARequired = *in.MFARequired
	}
	if in.AllowedTenants != nil {
		allowed := dedupeStrings(in.AllowedTenants)
		if len(allowed) == 0 {
			allowed = []string{"*"}
		}
		existing.AllowedTenants = allowed
	}
	existing.UpdatedAt = time.Now().UTC().Format(time.RFC3339)
	if err := s.staffRepo.UpdatePlatformUser(ctx, existing); err != nil {
		return nil, err
	}
	return existing.Clone(), nil
}

func (s *CoreService) RevokePlatformUserSessions(ctx context.Context, userID string) (int, error) {
	if s.staffRepo == nil {
		return 0, apperr.Internal("Repositorio de personal interno no disponible")
	}
	return s.staffRepo.BumpPlatformUserSessionVersion(ctx, userID)
}

func (s *CoreService) SetTenantMaintenance(ctx context.Context, tenantID string, enabled bool, message string) (*domain.Tenant, error) {
	cleanID := strings.TrimSpace(tenantID)
	if cleanID == "" {
		return nil, apperr.Validation("Identificador de empresa requerido")
	}
	if err := s.repo.UpdateMaintenance(ctx, cleanID, enabled, message); err != nil {
		return nil, err
	}
	s.invalidateTenantCache(cleanID)
	return s.GetTenant(ctx, cleanID)
}

func (s *CoreService) SetTenantPaymentStatus(ctx context.Context, tenantID, paymentStatus string) (*domain.Tenant, error) {
	cleanID := strings.TrimSpace(tenantID)
	norm := strings.ToUpper(strings.TrimSpace(paymentStatus))
	if cleanID == "" || norm == "" {
		return nil, apperr.Validation("Estado de facturación inválido")
	}
	if err := s.repo.UpdatePaymentStatus(ctx, cleanID, norm); err != nil {
		return nil, err
	}
	s.invalidateTenantCache(cleanID)
	return s.GetTenant(ctx, cleanID)
}

func (s *CoreService) ChangeOwnPlatformPassword(ctx context.Context, userID, currentPassword, newPassword string) error {
	if s.staffRepo == nil {
		return apperr.Internal("Repositorio de personal interno no disponible")
	}
	if len(strings.TrimSpace(newPassword)) < 8 {
		return apperr.Validation("La nueva contraseña debe tener al menos 8 caracteres")
	}
	u, err := s.staffRepo.GetPlatformUserByID(ctx, userID)
	if err != nil {
		return err
	}
	if !authguard.VerifyPassword(currentPassword, u.PasswordHash) {
		return apperr.Unauthorized("La contraseña actual ingresada es incorrecta")
	}
	hash, err := authguard.HashPassword(newPassword)
	if err != nil {
		return apperr.Internal("Error procesando nueva contraseña")
	}
	u.PasswordHash = hash
	u.UpdatedAt = time.Now().UTC().Format(time.RFC3339)
	return s.staffRepo.UpdatePlatformUser(ctx, u)
}

func (s *CoreService) SetTenantCustomMonthlyCop(ctx context.Context, tenantID string, customCop int64) (*domain.Tenant, error) {
	cleanID := strings.TrimSpace(tenantID)
	if cleanID == "" || customCop < 0 {
		return nil, apperr.Validation("Tarifa mensual personalizada inválida")
	}
	if err := s.repo.UpdateCustomMonthlyCop(ctx, cleanID, customCop); err != nil {
		return nil, err
	}
	s.invalidateTenantCache(cleanID)
	return s.GetTenant(ctx, cleanID)
}

func (s *CoreService) RevokeTenantSessions(ctx context.Context, tenantID string) (int, error) {
	cleanID := strings.TrimSpace(tenantID)
	next, err := s.repo.BumpTenantSessionVersion(ctx, cleanID)
	if err != nil {
		return 0, err
	}
	s.invalidateTenantCache(cleanID)
	return next, nil
}

func (s *CoreService) RevokeTenantUserSessions(ctx context.Context, tenantID, userID string) (int, error) {
	cleanTen := strings.TrimSpace(tenantID)
	cleanUsr := strings.TrimSpace(userID)
	next, err := s.repo.BumpUserSessionVersion(ctx, cleanTen, cleanUsr)
	if err != nil {
		return 0, err
	}
	s.invalidateUserCache(cleanTen, cleanUsr)
	return next, nil
}

func (s *CoreService) AdminResetTenantUserPassword(ctx context.Context, tenantID, userID, newPassword string) (*domain.TenantUser, error) {
	if len(strings.TrimSpace(newPassword)) < 8 {
		return nil, apperr.Validation("La nueva contraseña debe tener al menos 8 caracteres")
	}
	usr, err := s.repo.GetUserByID(ctx, tenantID, userID)
	if err != nil {
		return nil, err
	}
	hash, err := authguard.HashPassword(newPassword)
	if err != nil {
		return nil, apperr.Internal("Error procesando contraseña")
	}
	usr.PasswordHash = hash
	if err := s.repo.UpdateUser(ctx, usr); err != nil {
		return nil, err
	}
	_, _ = s.repo.BumpUserSessionVersion(ctx, tenantID, userID)
	s.invalidateUserCache(tenantID, userID)
	return s.repo.GetUserByID(ctx, tenantID, userID)
}

func (s *CoreService) StartSupportImpersonation(ctx context.Context, tc authguard.TenantContext, targetTenantID, mode, reason string, durationMinutes int) (AuthOutput, error) {
	if tc.Plane != domain.PlanePlatform && tc.Role != domain.RoleSuperAdmin {
		return AuthOutput{}, apperr.Forbidden("Solo el personal de plataforma puede iniciar sesiones de soporte")
	}
	cleanTen := strings.TrimSpace(targetTenantID)
	if cleanTen == "" {
		return AuthOutput{}, apperr.Validation("Empresa destino requerida")
	}
	if !domain.CanAccessTenant(tc.AllowedTenants, cleanTen) {
		return AuthOutput{}, apperr.Forbidden("Tu cuenta no tiene alcance asignado sobre esta empresa")
	}
	if !domain.HasPlatformPermission(tc.PlatformPermissions, "datos_negocio.ver") {
		return AuthOutput{}, apperr.Forbidden("Tu rol no tiene habilitado el permiso para ver datos de negocio de clientes")
	}

	normMode := strings.ToLower(strings.TrimSpace(mode))
	if normMode == "" {
		normMode = "readonly"
	}
	if normMode != "readonly" && normMode != "readwrite" {
		return AuthOutput{}, apperr.Validation("Modo de soporte inválido: usa readonly o readwrite")
	}
	if normMode == "readwrite" {
		if !domain.HasPlatformPermission(tc.PlatformPermissions, "soporte.impersonar_escritura") {
			return AuthOutput{}, apperr.Forbidden("Tu rol no tiene permiso para soporte en modo escritura")
		}
	} else {
		if !domain.HasPlatformPermission(tc.PlatformPermissions, "soporte.impersonar_lectura") && !domain.HasPlatformPermission(tc.PlatformPermissions, "soporte.impersonar_escritura") {
			return AuthOutput{}, apperr.Forbidden("Tu rol no tiene permiso para iniciar sesión de soporte")
		}
	}

	cleanReason := strings.TrimSpace(reason)
	if tc.RequireDataReason && len(cleanReason) < 5 {
		return AuthOutput{}, apperr.Validation("Debes registrar un motivo o número de ticket (mínimo 5 caracteres) para acceder a los datos de este cliente")
	}
	if durationMinutes <= 0 {
		durationMinutes = 30
	}
	if durationMinutes > 60 {
		durationMinutes = 60
	}

	ten, err := s.repo.GetByID(ctx, cleanTen)
	if err != nil {
		return AuthOutput{}, err
	}
	if strings.EqualFold(strings.TrimSpace(ten.Status), "SUSPENDED") {
		return AuthOutput{}, apperr.Forbidden("No es posible abrir la estación de una empresa suspendida; reactívala primero")
	}

	return AuthOutput{
		Plane:               domain.PlanePlatform,
		Tenant:              ten.Clone(),
		CompanyTenant:       ten.Clone(),
		UserID:              tc.UserID,
		Role:                tc.Role,
		InternalRole:        tc.PlatformRole,
		Username:            tc.Username,
		FullName:            tc.FullName,
		IsCompanyAdmin:      normMode == "readwrite",
		IsDemo:              ten.IsDemo,
		SessionVersion:      tc.SessionVersion,
		PlatformRole:        tc.PlatformRole,
		PlatformPermissions: tc.PlatformPermissions,
		AllowedTenants:      tc.AllowedTenants,
		RequireDataReason:   tc.RequireDataReason,
		Impersonating:       true,
		ImpersonationMode:   normMode,
		ImpersonationReason: cleanReason,
		SessionTTL:          time.Duration(durationMinutes) * time.Minute,
	}, nil
}

func (s *CoreService) StopSupportImpersonation(ctx context.Context, tc authguard.TenantContext) (AuthOutput, error) {
	if tc.Plane != domain.PlanePlatform && tc.Role != domain.RoleSuperAdmin {
		return AuthOutput{}, apperr.Forbidden("Sesión de plataforma requerida")
	}
	ten, _ := s.defaultSuperAdminTenant(ctx)
	var companyCopy *domain.Tenant
	if ten != nil {
		companyCopy = ten.Clone()
	}
	return AuthOutput{
		Plane:               domain.PlanePlatform,
		Tenant:              ten,
		CompanyTenant:       companyCopy,
		UserID:              tc.UserID,
		Role:                tc.Role,
		InternalRole:        tc.PlatformRole,
		Username:            tc.Username,
		FullName:            tc.FullName,
		IsCompanyAdmin:      tc.PlatformRole == domain.PlatformRoleSuperAdmin,
		SessionVersion:      tc.SessionVersion,
		PlatformRole:        tc.PlatformRole,
		PlatformPermissions: tc.PlatformPermissions,
		AllowedTenants:      tc.AllowedTenants,
		RequireDataReason:   tc.RequireDataReason,
		Impersonating:       false,
	}, nil
}

func (s *CoreService) GetCatalogOverrides(ctx context.Context) (domain.CatalogOverrideConfig, error) {
	if s.staffRepo == nil {
		return domain.DefaultCatalogOverrideConfig(), nil
	}
	return s.staffRepo.GetCatalogOverrides(ctx)
}

func (s *CoreService) SaveCatalogOverrides(ctx context.Context, cfg domain.CatalogOverrideConfig) (domain.CatalogOverrideConfig, error) {
	if s.staffRepo == nil {
		return domain.DefaultCatalogOverrideConfig(), apperr.Internal("Repositorio no disponible")
	}
	if err := s.staffRepo.SaveCatalogOverrides(ctx, cfg); err != nil {
		return domain.DefaultCatalogOverrideConfig(), err
	}
	return s.staffRepo.GetCatalogOverrides(ctx)
}
