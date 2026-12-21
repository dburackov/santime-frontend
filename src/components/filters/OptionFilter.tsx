import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRightIcon } from '@/components/ui/icons';
import { FilterBlock } from './FilterBlock';
import { OptionValues, searchOptionValues } from './OptionValues';
import type { FilterOption } from './filterModel';

export function OptionFilter({ option }: { option: FilterOption }) {
  const popover = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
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

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <FilterBlock title={option.title} active={option.selected.length > 0} onClear={option.onClear}>
      <OptionValues values={option.values.slice(0, 5)} selected={option.selected} onChange={option.onChange} />
      {option.values.length > 5 && (
        <>
          <button ref={triggerRef} type="button" className="filter-option__more" aria-haspopup="dialog"
            aria-expanded={open} aria-controls={open ? titleId : undefined}
            onClick={(event) => {
              if (open) {
                close();
                return;
              }
              const panel = event.currentTarget.closest('.desktop-filters__body');
              const block = event.currentTarget.closest('.filter-block');
              if (!panel || !block) return;

              const headerBottom = document.querySelector('.header')?.getBoundingClientRect().bottom ?? 0;
              const gap = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--space-2'));
              const top = Math.max(headerBottom + gap, block.getBoundingClientRect().top);
              const left = panel.getBoundingClientRect().right;
              setSearch('');
              setPosition({
                '--filter-option-left': `${left + window.scrollX}px`,
                '--filter-option-top': `${top + window.scrollY}px`,
                '--filter-option-viewport-top': `${top}px`,
                '--filter-option-viewport-left': `${left}px`,
              } as CSSProperties);
            }}>
            Посмотреть все <ChevronRightIcon width={16} height={16} />
          </button>
          {position && createPortal(
            <div ref={popover} className="filter-option-dialog" role="dialog" aria-label={option.title} id={titleId} style={position}>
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
      )}
    </FilterBlock>
  );
}
