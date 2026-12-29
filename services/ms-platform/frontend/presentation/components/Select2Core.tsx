import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { normalizeSearchToken } from '../../domain/formatters';

export interface Select2Entry {
  readonly value: string;
  readonly label: string;
  readonly sublabel?: string;
  readonly searchText: string;
}

export interface InternalSelect2ControlProps {
  readonly id: string;
  readonly ariaLabel: string;
  readonly entries: readonly Select2Entry[];
  readonly value: string;
  readonly onChange: (newValue: string) => void;
  readonly placeholder: string;
  readonly allowClear: boolean;
  readonly searchable: boolean;
  readonly disabled?: boolean;
  readonly compact?: boolean;
  readonly onCreateNew?: () => void;
  readonly createLabel?: string;
}

export const InternalSelect2Control: React.FC<InternalSelect2ControlProps> = ({
  id,
  ariaLabel,
  entries,
  value,
  onChange,
  placeholder,
  allowClear,
  searchable,
  disabled = false,
  compact = false,
  onCreateNew,
  createLabel = '+ Nuevo',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 280, flipUp: false });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const selectedEntry = useMemo(() => entries.find((e) => e.value === value) || null, [entries, value]);

  const filteredEntries = useMemo(() => {
    const q = normalizeSearchToken(query);
    if (!q) return entries;
    const words = q.split(/\s+/).filter(Boolean);
    return entries.filter((entry) => words.every((w) => entry.searchText.includes(w)));
  }, [entries, query]);

  const recomputePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const viewportH = window.visualViewport?.height || window.innerHeight || 800;
    const viewportW = window.visualViewport?.width || window.innerWidth || 1280;
    const flipUp = viewportH - rect.bottom < 240 && rect.top > viewportH - rect.bottom;
    const minW = Math.min(240, Math.max(180, viewportW - 24));
    const maxW = Math.max(minW, viewportW - 24);
    const width = Math.min(Math.max(rect.width, minW), maxW);
    const left = Math.max(12, Math.min(rect.left, viewportW - width - 12));
    setCoords({ top: flipUp ? rect.top - 6 : rect.bottom + 6, left, width, flipUp });
  }, []);

  const openMenu = useCallback(() => {
    if (disabled) return;
    recomputePosition();
    setQuery('');
    const idx = entries.findIndex((e) => e.value === value);
    setHighlightIdx(idx >= 0 ? idx : 0);
    setOpen(true);
  }, [disabled, entries, recomputePosition, value]);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setQuery('');
  }, []);

  useEffect(() => {
    if (!open) return;
    const raf = window.requestAnimationFrame(() => {
      if (searchable && searchInputRef.current && window.innerWidth > 768) searchInputRef.current.focus();
    });
    const onPointer = (ev: MouseEvent | TouchEvent) => {
      const target = ev.target as Node | null;
      if (!target || triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return;
      closeMenu();
    };
    const onScrollOrResize = (ev: Event) => {
      if (ev.type === 'scroll' && popoverRef.current && ev.target instanceof Node && popoverRef.current.contains(ev.target)) {
        return;
      }
      recomputePosition();
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('touchstart', onPointer, { passive: true });
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('touchstart', onPointer);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [open, searchable, closeMenu, recomputePosition]);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[highlightIdx]?.scrollIntoView?.({ block: 'nearest' });
  }, [highlightIdx, open]);

  const selectValue = (nextVal: string) => {
    onChange(nextVal);
    closeMenu();
    triggerRef.current?.focus();
  };

  const handleKeyDown = (ev: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp' || ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        openMenu();
      }
      return;
    }
    if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      closeMenu();
      triggerRef.current?.focus();
    } else if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      setHighlightIdx((p) => (filteredEntries.length === 0 ? 0 : (p + 1) % filteredEntries.length));
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      setHighlightIdx((p) => (filteredEntries.length === 0 ? 0 : (p - 1 + filteredEntries.length) % filteredEntries.length));
    } else if (ev.key === 'Enter') {
      ev.preventDefault();
      const target = filteredEntries[highlightIdx];
      if (target) selectValue(target.value);
    } else if (ev.key === 'Tab') {
      closeMenu();
    }
  };

  const popoverStyle: React.CSSProperties = coords.flipUp
    ? { left: coords.left, width: coords.width, bottom: Math.max(12, (window.innerHeight || 800) - coords.top), zIndex: 3500 }
    : { top: coords.top, left: coords.left, width: coords.width, zIndex: 3500 };

  return (
    <div className="pk-s2-root">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`pk-s2-trigger${open ? ' open' : ''}${compact ? ' compact' : ''}`}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={handleKeyDown}
      >
        {selectedEntry ? (
          <span className="pk-s2-value" title={selectedEntry.label}>{selectedEntry.label}</span>
        ) : (
          <span className="pk-s2-placeholder">{placeholder}</span>
        )}
        <span className="pk-s2-indicators">
          {allowClear && value !== '' && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              title="Limpiar selección"
              className="pk-s2-clear"
              onClick={(ev) => { ev.stopPropagation(); onChange(''); }}
            >×</span>
          )}
          <svg className="pk-s2-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </span>
      </button>

      {open && typeof document !== 'undefined' && createPortal(
        <div ref={popoverRef} className="pk-s2-popover" style={popoverStyle} role="listbox" aria-label={ariaLabel} onKeyDown={handleKeyDown}>
          {searchable && (
            <div className="pk-s2-search-wrap">
              <input
                ref={searchInputRef}
                type="text"
                className="pk-s2-search"
                placeholder="Buscar por nombre, código o identificación..."
                value={query}
                onChange={(ev) => { setQuery(ev.target.value); setHighlightIdx(0); }}
              />
            </div>
          )}
          <div className="pk-s2-options">
            {filteredEntries.length === 0 ? (
              <div className="pk-s2-empty">{query.trim() ? `Sin resultados para "${query.trim()}"` : 'No hay opciones disponibles'}</div>
            ) : (
              filteredEntries.map((entry, idx) => (
                <button
                  key={`${entry.value}__${idx}`}
                  ref={(el) => { optionRefs.current[idx] = el; }}
                  type="button"
                  role="option"
                  aria-selected={entry.value === value}
                  className={`pk-s2-option${entry.value === value ? ' selected' : ''}${idx === highlightIdx ? ' highlighted' : ''}`}
                  onMouseEnter={() => setHighlightIdx(idx)}
                  onClick={() => selectValue(entry.value)}
                >
                  <span className="pk-s2-option-text">
                    <span>{entry.label}</span>
                    {entry.sublabel && <span className="pk-s2-option-sub">{entry.sublabel}</span>}
                  </span>
                </button>
              ))
            )}
          </div>
          {onCreateNew && (
            <div className="pk-s2-footer">
              <button type="button" className="pk-s2-create-btn" onClick={() => { closeMenu(); onCreateNew(); }}>
                {createLabel}
              </button>
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  );
};
