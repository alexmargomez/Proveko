import type { HttpTransport, TenantUserRecord } from '@platform/ui-sdk';
import type { LoginResponse, RegisterTenantResponse } from '../domain/authModels';
import type { CompanyUserPayload, CompanyUsersBundle, ModuleActivationPayload } from '../domain/companyModels';
import type { CoreShellRepository } from '../domain/ports';

async function postPublicJson<T>(path: string, body: unknown): Promise<{ ok: boolean; data: T }> {
  const resp = await fetch(path, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await resp.json()) as T;
  return { ok: resp.ok, data };
}

export function createCoreShellRepository(transport: HttpTransport): CoreShellRepository {
  return {
    async loginCompany(username: string, password: string): Promise<LoginResponse> {
      return transport.apiPost<LoginResponse>('/api/v1/core/login', { username, password });
    },

    async loginPlatformStaff(email: string, password: string): Promise<LoginResponse> {
      const { ok, data } = await postPublicJson<LoginResponse>('/api/v1/core/login', {
        username: email.trim(),
        password,
      });
      if (!ok) {
        return { ...data, ok: false, error: data.error || 'Credenciales inválidas' };
      }
      return { ...data, ok: true };
    },

    async verifyPlatformTotp(challengeToken: string, code: string): Promise<LoginResponse> {
      const { ok, data } = await postPublicJson<LoginResponse>('/api/v1/core/verify-totp', {
        challengeToken,
        code: code.trim(),
      });
      if (!ok) {
        return { ...data, ok: false, error: data.error || 'Código 2FA inválido o expirado' };
      }
      return { ...data, ok: true };
    },

    async registerTenant(payload: Record<string, unknown>): Promise<RegisterTenantResponse> {
      return transport.apiPost<RegisterTenantResponse>('/api/v1/core/register', payload);
    },

    async listCompanyUsers(): Promise<CompanyUsersBundle> {
      const res = await transport.apiGet<Partial<CompanyUsersBundle>>('/api/v1/core/company/users');
      return {
        users: res.users || [],
        maxUsersAllowed: res.maxUsersAllowed || 15,
        roleTemplates: res.roleTemplates || [],
      };
    },

    async createCompanyUser(payload: CompanyUserPayload): Promise<{ ok: boolean; user?: TenantUserRecord }> {
      return transport.apiPost<{ ok: boolean; user?: TenantUserRecord }>('/api/v1/core/company/users', payload);
    },

    async updateCompanyUser(userId: string, payload: CompanyUserPayload): Promise<void> {
      await transport.apiPut(`/api/v1/core/company/users/${encodeURIComponent(userId)}`, payload);
    },

    async deleteCompanyUser(userId: string): Promise<void> {
      await transport.apiDelete(`/api/v1/core/company/users/${encodeURIComponent(userId)}`);
    },

    async activateCompanyModules(payload: ModuleActivationPayload): Promise<void> {
      await transport.apiPost('/api/v1/core/company/activate-modules', payload);
    },

    async fetchRemoteBundleSource(moduleUrl: string): Promise<string> {
      return transport.apiGetText(moduleUrl);
    },
  };
}
