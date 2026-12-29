import { useEffect, useId, useRef, useState } from 'react';

interface ModalLayerEntry {
  readonly id: string;
  readonly onEscape: () => void;
  readonly lockScroll: boolean;
}

const BASE_Z_INDEX = 2000;
const Z_STEP = 20;

let stack: readonly ModalLayerEntry[] = [];
let prevBodyOverflow: string | null = null;
let keyListenerBound = false;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((fn) => fn());
}

function syncBodyOverflow(): void {
  if (typeof document === 'undefined') return;
  const shouldLock = stack.some((entry) => entry.lockScroll);
  if (shouldLock) {
    if (prevBodyOverflow === null) {
      prevBodyOverflow = document.body.style.overflow;
    }
    document.body.style.overflow = 'hidden';
  } else if (prevBodyOverflow !== null) {
    document.body.style.overflow = prevBodyOverflow;
    prevBodyOverflow = null;
  }
}

function handleGlobalKeyDown(ev: KeyboardEvent): void {
  if (ev.key !== 'Escape' || stack.length === 0) return;
  const top = stack[stack.length - 1];
  if (top) {
    ev.stopPropagation();
    top.onEscape();
  }
}

function ensureKeyListener(): void {
  if (typeof window === 'undefined') return;
  if (stack.length > 0 && !keyListenerBound) {
    window.addEventListener('keydown', handleGlobalKeyDown);
    keyListenerBound = true;
  } else if (stack.length === 0 && keyListenerBound) {
    window.removeEventListener('keydown', handleGlobalKeyDown);
    keyListenerBound = false;
  }
}

export function registerModalLayer(entry: ModalLayerEntry): number {
  stack = [...stack.filter((item) => item.id !== entry.id), entry];
  syncBodyOverflow();
  ensureKeyListener();
  notify();
  return getModalLayerZIndex(entry.id);
}

export function unregisterModalLayer(id: string): void {
  const next = stack.filter((item) => item.id !== id);
  if (next.length === stack.length) return;
  stack = next;
  syncBodyOverflow();
  ensureKeyListener();
  notify();
}

export function getModalLayerZIndex(id: string): number {
  const idx = stack.findIndex((item) => item.id === id);
  return idx >= 0 ? BASE_Z_INDEX + idx * Z_STEP : BASE_Z_INDEX;
}

export function isTopModalLayer(id: string): boolean {
  return stack.length > 0 && stack[stack.length - 1].id === id;
}

export function useModalStackLayer(
  open: boolean,
  onEscape: () => void,
  options?: { readonly lockScroll?: boolean }
): { readonly zIndex: number; readonly isTop: boolean } {
  const layerId = useId();
  const escapeRef = useRef(onEscape);
  escapeRef.current = onEscape;
  const lockScroll = options?.lockScroll ?? true;

  const [state, setState] = useState<{ zIndex: number; isTop: boolean }>(() => ({
    zIndex: BASE_Z_INDEX,
    isTop: true,
  }));

  useEffect(() => {
    if (!open) {
      unregisterModalLayer(layerId);
      return;
    }

    const sync = () => {
      setState({
        zIndex: getModalLayerZIndex(layerId),
        isTop: isTopModalLayer(layerId),
      });
    };

    listeners.add(sync);
    registerModalLayer({
      id: layerId,
      onEscape: () => escapeRef.current(),
      lockScroll,
    });
    sync();

    return () => {
      listeners.delete(sync);
      unregisterModalLayer(layerId);
    };
  }, [layerId, lockScroll, open]);

  return state;
}
