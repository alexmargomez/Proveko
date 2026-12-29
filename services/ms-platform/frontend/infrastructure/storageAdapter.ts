export function readStoredNav<T extends string>(key: string, fallback: T): T {
  try {
    const val = sessionStorage.getItem(key);
    return val ? (val as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStoredNav(key: string, val: string): void {
  try {
    if (val) sessionStorage.setItem(key, val);
    else sessionStorage.removeItem(key);
  } catch {
    // Ignore browser quota restrictions
  }
}

export function readLocalFlag(key: string): string {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

export function writeLocalFlag(key: string, val: string): void {
  try {
    if (val) localStorage.setItem(key, val);
    else localStorage.removeItem(key);
  } catch {
    // Ignore browser quota restrictions
  }
}

export function clearLocalSessionStorage(): void {
  try {
    localStorage.removeItem('pk_jwt');
    localStorage.removeItem('pk_has_session');
    localStorage.removeItem('pk_role');
    localStorage.removeItem('pk_user');
    localStorage.removeItem('pk_plane');
  } catch {
    // Ignore storage cleanup restrictions
  }
  writeStoredNav('pk_ws_view', '');
  writeStoredNav('pk_active_svc', '');
  writeStoredNav('pk_active_mod', '');
  writeStoredNav('pk_impersonating', '');
}
