package application

import (
	"context"
	"ms-core/internal/domain"
	"ms-core/internal/platform/apperr"
	"ms-core/internal/platform/authguard"
	"ms-core/internal/platform/totp"
	"strings"
	"time"
)

type TOTPSetupOutput struct {
	UserID     string `json:"userId"`
	Secret     string `json:"secret"`
	OTPAuthURI string `json:"otpauthUri"`
}

func (s *CoreService) SeedPlatformDefaults(ctx context.Context) error {
	if s.staffRepo == nil {
		return nil
	}
	now := time.Now().UTC().Format(time.RFC3339)
	for _, role := range domain.OfficialPlatformRoles(now) {
		if existing, err := s.staffRepo.GetPlatformRole(ctx, role.RoleKey); err == nil && existing != nil {
			continue
		}
		if err := s.staffRepo.UpsertPlatformRole(ctx, role); err != nil {
			return err
		}
	}

	if existing, err := s.staffRepo.GetPlatformUserByEmail(ctx, s.superEmail); err == nil && existing != nil {
		return nil
	}
	superUser := &domain.PlatformUser{
		UserID:         "usr_platform_superadmin",
		Email:          s.superEmail,
		FullName:       "SuperAdministrador Corporativo",
		PasswordHash:   s.superPassHash,
		RoleKey:        domain.PlatformRoleSuperAdmin,
		Status:         "ACTIVE",
		MFAEnabled:     false,
		MFARequired:    false,
		AllowedTenants: []string{"*"},
		SessionVersion: 1,
		CreatedAt:      now,
		UpdatedAt:      now,
	}
	if err := s.staffRepo.CreatePlatformUser(ctx, superUser); err != nil {
		if !apperr.IsKind(err, apperr.KindConflict) {
			return err
		}
	}
	return nil
}

func (s *CoreService) authenticatePlatformUser(ctx context.Context, email, password string) (AuthOutput, bool, error) {
	if s.staffRepo == nil {
		return AuthOutput{}, false, nil
	}
	u, err := s.staffRepo.GetPlatformUserByEmail(ctx, email)
	if err != nil {
		if apperr.IsKind(err, apperr.KindNotFound) {
			return AuthOutput{}, false, nil
		}
		return AuthOutput{}, true, err
	}
	if !authguard.VerifyPassword(password, u.PasswordHash) {
		return AuthOutput{}, true, apperr.Unauthorized("Credenciales de acceso inválidas")
	}
	if strings.EqualFold(strings.TrimSpace(u.Status), "SUSPENDED") {
		return AuthOutput{}, true, apperr.Forbidden("Tu cuenta de operador interno se encuentra suspendida")
	}
	role, err := s.staffRepo.GetPlatformRole(ctx, u.RoleKey)
	if err != nil {
		return AuthOutput{}, true, apperr.Forbidden("El rol asignado a tu cuenta de plataforma no existe")
	}

	requireMFA := u.MFAEnabled || u.MFARequired || role.RequireMFA
	if requireMFA {
		var setupSecret, setupURI string
		requiresSetup := false
		if !u.MFAEnabled || strings.TrimSpace(u.MFASecretEncrypted) == "" {
			requiresSetup = true
			if strings.TrimSpace(u.MFASecretEncrypted) != "" && s.vault != nil {
				if plain, openErr := s.vault.OpenSecret("totp:"+u.UserID, u.MFASecretEncrypted); openErr == nil && plain != "" {
					setupSecret = plain
				}
			}
			if setupSecret == "" {
				sec, genErr := totp.GenerateSecret()
				if genErr != nil {
					return AuthOutput{}, true, apperr.Internal("No fue posible generar secreto 2FA")
				}
				setupSecret = sec
				sealed := sec
				if s.vault != nil {
					if enc, sealErr := s.vault.SealSecret("totp:"+u.UserID, sec); sealErr == nil {
						sealed = enc
					}
				}
				u.MFASecretEncrypted = sealed
				u.UpdatedAt = time.Now().UTC().Format(time.RFC3339)
				if updErr := s.staffRepo.UpdatePlatformUser(ctx, u); updErr != nil {
					return AuthOutput{}, true, updErr
				}
			}
			setupURI = totp.BuildOTPAuthURI("Proveko Admin", u.Email, setupSecret)
		}
		return AuthOutput{
			Plane:               domain.PlanePlatform,
			UserID:              u.UserID,
			Role:                platformJWTCompatRole(role.RoleKey),
			InternalRole:        role.RoleKey,
			Username:            u.Email,
			FullName:            u.FullName,
			PlatformRole:        role.RoleKey,
			PlatformPermissions: role.Permissions,
			AllowedTenants:      u.AllowedTenants,
			RequireDataReason:   role.RequireDataReason,
			SessionVersion:      u.SessionVersion,
			RequiresTOTP:        true,
			RequiresTOTPSetup:   requiresSetup,
			TOTPSetupSecret:     setupSecret,
			TOTPSetupURI:        setupURI,
		}, true, nil
	}

	return s.buildPlatformAuthOutput(ctx, u, role)
}

func (s *CoreService) buildPlatformAuthOutput(ctx context.Context, u *domain.PlatformUser, role *domain.PlatformRole) (AuthOutput, bool, error) {
	now := time.Now().UTC().Format(time.RFC3339)
	_ = s.staffRepo.TouchPlatformUserLogin(ctx, u.UserID, now)

	ten, _ := s.defaultSuperAdminTenant(ctx)
	var companyCopy *domain.Tenant
	if ten != nil {
		companyCopy = ten.Clone()
	}
	return AuthOutput{
		Plane:               domain.PlanePlatform,
		Tenant:              ten,
		CompanyTenant:       companyCopy,
		UserID:              u.UserID,
		Role:                platformJWTCompatRole(role.RoleKey),
		InternalRole:        role.RoleKey,
		Username:            u.Email,
		FullName:            u.FullName,
		IsCompanyAdmin:      role.RoleKey == domain.PlatformRoleSuperAdmin,
		PlatformRole:        role.RoleKey,
		PlatformPermissions: role.Permissions,
		AllowedTenants:      u.AllowedTenants,
		RequireDataReason:   role.RequireDataReason,
		SessionVersion:      u.SessionVersion,
	}, true, nil
}

func platformJWTCompatRole(roleKey string) string {
	if roleKey == domain.PlatformRoleSuperAdmin {
		return domain.RoleSuperAdmin
	}
	return "platform_staff"
}

func (s *CoreService) VerifyPlatformTOTP(ctx context.Context, userID, code string) (AuthOutput, error) {
	if s.staffRepo == nil {
		return AuthOutput{}, apperr.Internal("Repositorio de personal interno no disponible")
	}
	u, err := s.staffRepo.GetPlatformUserByID(ctx, userID)
	if err != nil {
		return AuthOutput{}, apperr.Unauthorized("Operador no encontrado")
	}
	if strings.EqualFold(strings.TrimSpace(u.Status), "SUSPENDED") {
		return AuthOutput{}, apperr.Forbidden("Tu cuenta de operador interno se encuentra suspendida")
	}
	if strings.TrimSpace(u.MFASecretEncrypted) == "" {
		return AuthOutput{}, apperr.Validation("El operador no tiene un secreto TOTP configurado")
	}
	plainSecret := u.MFASecretEncrypted
	if s.vault != nil {
		if opened, openErr := s.vault.OpenSecret("totp:"+u.UserID, u.MFASecretEncrypted); openErr == nil && opened != "" {
			plainSecret = opened
		}
	}
	if !totp.VerifyCode(plainSecret, code, time.Now()) {
		return AuthOutput{}, apperr.Unauthorized("Código 2FA inválido o expirado")
	}
	if !u.MFAEnabled {
		u.MFAEnabled = true
		u.UpdatedAt = time.Now().UTC().Format(time.RFC3339)
		if err := s.staffRepo.UpdatePlatformUser(ctx, u); err != nil {
			return AuthOutput{}, err
		}
	}
	role, err := s.staffRepo.GetPlatformRole(ctx, u.RoleKey)
	if err != nil {
		return AuthOutput{}, apperr.Forbidden("Rol de plataforma inválido")
	}
	out, _, err := s.buildPlatformAuthOutput(ctx, u, role)
	return out, err
}

func (s *CoreService) SetupPlatformUserTOTP(ctx context.Context, userID string) (TOTPSetupOutput, error) {
	if s.staffRepo == nil {
		return TOTPSetupOutput{}, apperr.Internal("Repositorio de personal interno no disponible")
	}
	u, err := s.staffRepo.GetPlatformUserByID(ctx, userID)
	if err != nil {
		return TOTPSetupOutput{}, err
	}
	secret, err := totp.GenerateSecret()
	if err != nil {
		return TOTPSetupOutput{}, apperr.Internal("Error generando secreto TOTP")
	}
	sealed := secret
	if s.vault != nil {
		if enc, sealErr := s.vault.SealSecret("totp:"+u.UserID, secret); sealErr == nil {
			sealed = enc
		}
	}
	u.MFASecretEncrypted = sealed
	u.MFAEnabled = true
	u.UpdatedAt = time.Now().UTC().Format(time.RFC3339)
	if err := s.staffRepo.UpdatePlatformUser(ctx, u); err != nil {
		return TOTPSetupOutput{}, err
	}
	return TOTPSetupOutput{
		UserID:     u.UserID,
		Secret:     secret,
		OTPAuthURI: totp.BuildOTPAuthURI("Proveko Admin", u.Email, secret),
	}, nil
}

func (s *CoreService) DisablePlatformUserTOTP(ctx context.Context, userID string) (*domain.PlatformUser, error) {
	if s.staffRepo == nil {
		return nil, apperr.Internal("Repositorio de personal interno no disponible")
	}
	u, err := s.staffRepo.GetPlatformUserByID(ctx, userID)
	if err != nil {
		return nil, err
	}
	u.MFAEnabled = false
	u.MFASecretEncrypted = ""
	u.UpdatedAt = time.Now().UTC().Format(time.RFC3339)
	if err := s.staffRepo.UpdatePlatformUser(ctx, u); err != nil {
		return nil, err
	}
	return u.Clone(), nil
}

func (s *CoreService) ListPlatformRoles(ctx context.Context) ([]*domain.PlatformRole, error) {
	if s.staffRepo == nil {
		return nil, apperr.Internal("Repositorio de personal interno no disponible")
	}
	return s.staffRepo.ListPlatformRoles(ctx)
}

func (s *CoreService) CreatePlatformRole(ctx context.Context, in domain.CreatePlatformRoleInput) (*domain.PlatformRole, error) {
	if s.staffRepo == nil {
		return nil, apperr.Internal("Repositorio de personal interno no disponible")
	}
	key := sanitizeRoleKey(in.RoleKey)
	name := strings.TrimSpace(in.DisplayName)
	if key == "" || name == "" {
		return nil, apperr.Validation("Clave y nombre visible del rol son obligatorios")
	}
	if _, err := s.staffRepo.GetPlatformRole(ctx, key); err == nil {
		return nil, apperr.Conflict("Ya existe un rol de plataforma con esa clave")
	}
	perms, err := validatePlatformPermissions(in.Permissions)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC().Format(time.RFC3339)
	role := &domain.PlatformRole{
		RoleKey:           key,
		DisplayName:       name,
		Description:       strings.TrimSpace(in.Description),
		IsSystem:          false,
		RequireMFA:        in.RequireMFA,
		RequireDataReason: in.RequireDataReason,
		Permissions:       perms,
		CreatedAt:         now,
		UpdatedAt:         now,
	}
	if err := s.staffRepo.UpsertPlatformRole(ctx, role); err != nil {
		return nil, err
	}
	return role.Clone(), nil
}

func (s *CoreService) UpdatePlatformRole(ctx context.Context, roleKey string, in domain.UpdatePlatformRoleInput) (*domain.PlatformRole, error) {
	if s.staffRepo == nil {
		return nil, apperr.Internal("Repositorio de personal interno no disponible")
	}
	existing, err := s.staffRepo.GetPlatformRole(ctx, roleKey)
	if err != nil {
		return nil, err
	}
	if name := strings.TrimSpace(in.DisplayName); name != "" {
		existing.DisplayName = name
	}
	if in.Description != "" {
		existing.Description = strings.TrimSpace(in.Description)
	}
	if in.RequireMFA != nil {
		existing.RequireMFA = *in.RequireMFA
	}
	if in.RequireDataReason != nil {
		existing.RequireDataReason = *in.RequireDataReason
	}
	if existing.RoleKey != domain.PlatformRoleSuperAdmin && in.Permissions != nil {
		perms, pErr := validatePlatformPermissions(in.Permissions)
		if pErr != nil {
			return nil, pErr
		}
		existing.Permissions = perms
	}
	existing.UpdatedAt = time.Now().UTC().Format(time.RFC3339)
	if err := s.staffRepo.UpsertPlatformRole(ctx, existing); err != nil {
		return nil, err
	}
	return existing.Clone(), nil
}

func (s *CoreService) DeletePlatformRole(ctx context.Context, roleKey string) error {
	if s.staffRepo == nil {
		return apperr.Internal("Repositorio de personal interno no disponible")
	}
	return s.staffRepo.DeletePlatformRole(ctx, roleKey)
}

func (s *CoreService) ListPlatformUsers(ctx context.Context) ([]*domain.PlatformUser, error) {
	if s.staffRepo == nil {
		return nil, apperr.Internal("Repositorio de personal interno no disponible")
	}
	return s.staffRepo.ListPlatformUsers(ctx)
}
