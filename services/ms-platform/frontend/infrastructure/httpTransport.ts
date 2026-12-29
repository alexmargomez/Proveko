import type { HttpTransport } from '../domain/contracts';

export function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export interface BaseTransportConfig {
  readonly getToken: () => string;
  readonly onTokenUpdate: (nextToken: string) => void;
  readonly onUnauthorized: () => void;
  readonly onError: (message: string) => void;
}

export function createBaseHttpTransport(cfg: BaseTransportConfig): HttpTransport {
  const buildHeaders = (extra?: Record<string, string>): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json', ...(extra || {}) };
    const tok = cfg.getToken();
    if (tok) h['Authorization'] = `Bearer ${tok}`;
    return h;
  };

  const request = async <T,>(
    method: string,
    path: string,
    body?: unknown,
    extraHeaders?: Record<string, string>
  ): Promise<T> => {
    const res = await fetch(path, {
      method,
      credentials: 'include',
      headers: buildHeaders(extraHeaders),
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    let data: Record<string, unknown> | null = null;
    try {
      data = (await res.json()) as Record<string, unknown>;
    } catch {
      data = null;
    }
    if (res.status === 401 && !path.endsWith('/login') && !path.endsWith('/public-catalog')) {
      cfg.onUnauthorized();
    }
    if (!res.ok || data?.ok === false) {
      const errMsg = (typeof data?.error === 'string' && data.error) || `Error HTTP ${res.status}`;
      cfg.onError(errMsg);
      throw new Error(errMsg);
    }
    if (typeof data?.token === 'string' && data.token) {
      cfg.onTokenUpdate(data.token);
    }
    return data as T;
  };

  const apiGetText = async (path: string): Promise<string> => {
    const headers: Record<string, string> = {};
    const tok = cfg.getToken();
    if (tok) headers['Authorization'] = `Bearer ${tok}`;
    const res = await fetch(path, { method: 'GET', credentials: 'include', headers });
    if (res.status === 401) {
      cfg.onUnauthorized();
    }
    const text = await res.text();
    if (!res.ok) {
      try {
        const parsed = JSON.parse(text) as { error?: string };
        if (typeof parsed?.error === 'string' && parsed.error.trim()) {
          throw new Error(parsed.error.trim());
        }
      } catch (err) {
        if (err instanceof Error && !err.message.includes('JSON')) {
          throw err;
        }
      }
      throw new Error(`No fue posible cargar el recurso (${res.status})`);
    }
    return text;
  };

  return {
    apiGet: <T,>(path: string) => request<T>('GET', path),
    apiGetText,
    apiPost: <T,>(path: string, body: unknown, idempotencyKey?: string) =>
      request<T>('POST', path, body, { 'Idempotency-Key': idempotencyKey || makeIdempotencyKey() }),
    apiPut: <T,>(path: string, body: unknown) =>
      request<T>('PUT', path, body, { 'Idempotency-Key': makeIdempotencyKey() }),
    apiDelete: <T,>(path: string) =>
      request<T>('DELETE', path, undefined, { 'Idempotency-Key': makeIdempotencyKey() }),
  };
}

export function createScopedTransport(base: HttpTransport, allowedApiPrefix: string): HttpTransport {
  const normalizedPrefix = '/' + allowedApiPrefix.replace(/^\/+|\/+$/g, '');

  const resolveScopedPath = (rawPath: string): string => {
    const clean = rawPath.trim();
    if (clean === normalizedPrefix || clean.startsWith(`${normalizedPrefix}/`) || clean.startsWith(`${normalizedPrefix}?`)) {
      return clean;
    }
    if (clean.startsWith('/api/')) {
      throw new Error(`Acceso HTTP fuera del prefijo autorizado (${normalizedPrefix}): ${clean}`);
    }
    const suffix = clean.startsWith('/') ? clean : `/${clean}`;
    return `${normalizedPrefix}${suffix}`;
  };

  return {
    apiGet: <T,>(path: string) => base.apiGet<T>(resolveScopedPath(path)),
    apiGetText: (path: string) => base.apiGetText(resolveScopedPath(path)),
    apiPost: <T,>(path: string, body: unknown, idempotencyKey?: string) =>
      base.apiPost<T>(resolveScopedPath(path), body, idempotencyKey),
    apiPut: <T,>(path: string, body: unknown) => base.apiPut<T>(resolveScopedPath(path), body),
    apiDelete: <T,>(path: string) => base.apiDelete<T>(resolveScopedPath(path)),
  };
}
