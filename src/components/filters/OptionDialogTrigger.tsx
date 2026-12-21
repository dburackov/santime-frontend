import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { OptionValues, searchOptionValues } from './OptionValues';
import type { FilterOption } from './filterModel';

export function OptionDialogTrigger({ option, placement, className, children }: {
  option: FilterOption;
  placement: 'sidebar' | 'chip';
  className: string;
  children: ReactNode;
}) {
  const popover = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogId = useId();
  const [position, setPosition] = useState<CSSProperties | null>(null);
  const open = position !== null;
  const [search, setSearch] = useState('');

  function close() {
    setPosition(null);
    triggerRef.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus({ preventScroll: true });

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (popover.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setPosition(null);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      close();
    }

    function handleResize() {
      setPosition(null);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [open]);

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    if (open) {
      close();
      return;
    }

    const headerBottom = document.querySelector('.header')?.getBoundingClientRect().bottom ?? 0;
    const gap = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--space-2'));
    let top: number;
    let left: number;
    if (placement === 'sidebar') {
      const panel = event.currentTarget.closest('.desktop-filters__body');
      const block = event.currentTarget.closest('.filter-block');
      if (!panel || !block) return;
      top = Math.max(headerBottom + gap, block.getBoundingClientRect().top);
      left = panel.getBoundingClientRect().right;
    } else {
      const chip = event.currentTarget.closest('.filter-chip');
      if (!chip) return;
      const rect = chip.getBoundingClientRect();
      top = Math.max(headerBottom + gap, rect.bottom + gap);
      left = rect.left;
    }

    setSearch('');
    setPosition({
      '--filter-option-left': `${left + window.scrollX}px`,
      '--filter-option-top': `${top + window.scrollY}px`,
      '--filter-option-viewport-top': `${top}px`,
      '--filter-option-viewport-left': `${left}px`,
      '--filter-option-scroll-left': `${window.scrollX}px`,
    } as CSSProperties);
  }

  return (
    <>
      <button ref={triggerRef} type="button" className={className} aria-haspopup="dialog"
        aria-expanded={open} aria-controls={open ? dialogId : undefined} onClick={toggle}>
        {children}
      </button>
      {position && createPortal(
        <div ref={popover} className={`filter-option-dialog${placement === 'chip' ? ' filter-option-dialog--chip' : ''}`}
          role="dialog" aria-label={option.title} id={dialogId} style={position}>
          <div className="filter-option-dialog__content">
            <input ref={searchRef} type="search" className="filter-text-input" aria-label={`Поиск: ${option.title}`}
              placeholder="Поиск" value={search} onChange={(event) => setSearch(event.target.value)} />
            <div className="filter-option-dialog__list">
              <OptionValues values={searchOptionValues(option.values, search)} selected={option.selected} onChange={option.onChange} />
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
