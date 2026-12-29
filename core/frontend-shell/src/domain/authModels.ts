import type { TenantSummary } from '@platform/ui-sdk';

export interface LoginResponse {
  readonly ok?: boolean;
  readonly plane?: string;
  readonly requiresTotp?: boolean;
  readonly requiresTotpSetup?: boolean;
  readonly challengeToken?: string;
  readonly totpSetupSecret?: string;
  readonly totpSetupUri?: string;
  readonly token?: string;
  readonly role?: string;
  readonly internalRole?: string;
  readonly platformRole?: string;
  readonly platformPermissions?: string[];
  readonly allowedTenants?: string[];
  readonly requireDataReason?: boolean;
  readonly username?: string;
  readonly fullName?: string;
  readonly isCompanyAdmin?: boolean;
  readonly isDemo?: boolean;
  readonly tenant?: TenantSummary | null;
  readonly companyTenant?: TenantSummary | null;
  readonly error?: string;
}

export interface RegisterTenantResponse {
  readonly token?: string;
  readonly role: string;
  readonly username?: string;
  readonly fullName?: string;
  readonly tenant: TenantSummary;
}

export interface ClientAnnouncement {
  readonly announcementId: string;
  readonly title: string;
  readonly message: string;
  readonly severity: string;
}

export function generateSecurePassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '#*!@$%';
  const all = upper + lower + digits + symbols;

  const bytes = new Uint32Array(14);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 0xffffffff);
    }
  }

  const chars = [
    upper[bytes[0] % upper.length],
    lower[bytes[1] % lower.length],
    digits[bytes[2] % digits.length],
    symbols[bytes[3] % symbols.length],
  ];
  for (let i = 4; i < 14; i++) {
    chars.push(all[bytes[i] % all.length]);
  }
  return chars.join('');
}
