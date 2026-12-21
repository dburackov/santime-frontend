import { useEffect, useId, useRef, useState } from 'react';
import { ChevronRightIcon, CloseIcon } from '@/components/ui/icons';
import { FilterBlock } from './FilterBlock';
import { OptionValues, searchOptionValues } from './OptionValues';
import type { FilterOption } from './filterModel';

export function OptionFilter({ option }: { option: FilterOption }) {
  const popover = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  function close() {
    popover.current?.hidePopover();
    triggerRef.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (open) searchRef.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <FilterBlock title={option.title} active={option.selected.length > 0} onClear={option.onClear}>
      <OptionValues values={option.values.slice(0, 5)} selected={option.selected} onChange={option.onChange} />
      {option.values.length > 5 && (
        <>
          <button ref={triggerRef} type="button" className="filter-option__more" aria-haspopup="dialog"
            aria-expanded={open} aria-controls={titleId} popoverTarget={titleId}
            onClick={() => {
              if (!popover.current?.matches(':popover-open')) {
                setSearch('');
                setOpen(true);
              }
            }}>
            Посмотреть все <ChevronRightIcon width={16} height={16} />
          </button>
          <div ref={popover} popover="auto" className="filter-option-dialog" role="dialog" aria-labelledby={`${titleId}-label`} id={titleId}
            onToggle={(event) => setOpen(event.newState === 'open')}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault();
                close();
              }
            }}>
            {open && (
              <div className="filter-option-dialog__content">
                <div className="filter-option-dialog__header">
                  <h2 id={`${titleId}-label`}>{option.title}</h2>
                  <button type="button" className="touch-target" aria-label="Закрыть" onClick={close}>
                    <CloseIcon width={20} height={20} />
                  </button>
                </div>
                <input ref={searchRef} type="search" className="filter-text-input" aria-label={`Поиск: ${option.title}`}
                  placeholder="Поиск" value={search} onChange={(event) => setSearch(event.target.value)} />
                <div className="filter-option-dialog__list">
                  <OptionValues values={searchOptionValues(option.values, search)} selected={option.selected} onChange={option.onChange} />
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </FilterBlock>
  );
}
