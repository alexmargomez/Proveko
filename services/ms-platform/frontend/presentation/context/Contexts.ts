import { createContext, useContext, useMemo } from 'react';
import type {
  LicenseContextValue,
  NavigationContextValue,
  PlatformContextValue,
  SessionContextValue,
  ToastContextValue,
} from '../../domain/contracts';

export const SessionContext = createContext<SessionContextValue | null>(null);
export const LicenseContext = createContext<LicenseContextValue | null>(null);
export const NavigationContext = createContext<NavigationContextValue | null>(null);
export const ToastContext = createContext<ToastContextValue | null>(null);

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession debe utilizarse dentro de <PlatformProvider>');
  return ctx;
}

export function useLicensing(): LicenseContextValue {
  const ctx = useContext(LicenseContext);
  if (!ctx) throw new Error('useLicensing debe utilizarse dentro de <PlatformProvider>');
  return ctx;
}

export function useNavigation(): NavigationContextValue {
  const ctx = useContext(NavigationContext);
  if (!ctx) throw new Error('useNavigation debe utilizarse dentro de <PlatformProvider>');
  return ctx;
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast debe utilizarse dentro de <PlatformProvider>');
  return ctx;
}

export function usePlatform(): PlatformContextValue {
  const session = useSession();
  const licensing = useLicensing();
  const navigation = useNavigation();
  const toastCtx = useToast();
  return useMemo(
    () => ({
      ...session,
      ...licensing,
      ...navigation,
      ...toastCtx,
    }),
    [session, licensing, navigation, toastCtx]
  );
}
