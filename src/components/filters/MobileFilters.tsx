import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/ui/icons';
import { Button } from '@/components/ui/Button';
import { formatProductsCount } from '@/utils/plural';
import { ActiveFilterChips } from './ActiveFilterChips';
import { FilterFields } from './FilterFields';
import { MobileOptionScreen } from './MobileOptionScreen';
import type { FilterResultState } from './FilterResult';
import type { FilterData, FilterOption } from './filterModel';

interface MobileFiltersProps extends FilterData, FilterResultState {
  options: FilterOption[];
  mobileDialogRef: RefObject<HTMLDialogElement | null>;
}

const DESKTOP_MEDIA = '(min-width: 1024px)';

export function MobileFilters(props: MobileFiltersProps) {
  const { mobileDialogRef, state, filters, options, busy, error, onRetry, resultCount } = props;
  const optionTrigger = useRef<HTMLButtonElement | null>(null);
  const [screenKey, setScreenKey] = useState<string | null>(null);
  const selected = options.find((option) => option.key === screenKey);

  function openOption(key: string, trigger: HTMLButtonElement) {
    optionTrigger.current = trigger;
    setScreenKey(key);
  }

  function backToFilters() {
    setScreenKey(null);
    requestAnimationFrame(() => optionTrigger.current?.focus());
  }

  function close() {
    setScreenKey(null);
    state.flush();
    mobileDialogRef.current?.close();
  }

  function cancel() {
    if (selected) backToFilters();
    else close();
  }

  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; });

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_MEDIA);
    const handleResize = (event: MediaQueryListEvent) => {
      if (event.matches && mobileDialogRef.current?.open) closeRef.current();
    };
    media.addEventListener('change', handleResize);
    return () => media.removeEventListener('change', handleResize);
  }, [mobileDialogRef]);

  return (
    <dialog
      ref={mobileDialogRef}
      className="mobile-filters"
      aria-label={selected?.title ?? 'Фильтры'}
      onClose={() => setScreenKey(null)}
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          cancel();
        }
      }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
    >
      <div className="mobile-filters__sheet">
        <div className="mobile-filters__main" hidden={Boolean(selected)}>
          <div className="mobile-filters__header">
            <div className="mobile-filters__heading">
              <button type="button" className="touch-target" aria-label="Закрыть фильтры" onClick={close}>
                <ChevronLeftIcon width={20} height={20} />
              </button>
              <h2>Фильтры</h2>
              {state.hasActiveFilters && (
                <button type="button" className="mobile-filters__reset" onClick={state.resetAllFilters}>
                  Сбросить всё
                </button>
              )}
            </div>
            <ActiveFilterChips state={state} filters={filters} options={options} inline onOpenOption={openOption} />
          </div>
          <div className="mobile-filters__body">
            <FilterFields {...props} renderOption={(option) => (
              <div className="filter-option-mobile" key={option.key}>
                <button type="button" className="filter-option-mobile__open" onClick={(event) => openOption(option.key, event.currentTarget)}>
                  <span>{option.title}</span>
                  <ChevronRightIcon width={20} height={20} />
                </button>
              </div>
            )} />
          </div>
          <div className="filter-mobile-bar">
            <Button className={`filter-mobile-bar__apply${busy ? ' filter-mobile-bar__apply--busy' : ''}`}
              onClick={error ? onRetry : close}>
              {error ? 'Повторить загрузку' : busy ? 'Обновляем товары…' : resultCount === undefined
                ? 'Показать товары'
                : `Показать ${formatProductsCount(resultCount)}`}
            </Button>
          </div>
        </div>
        {selected && (
          <MobileOptionScreen key={`${selected.key}:${state.searchParams.toString()}`} option={selected} onBack={backToFilters}
            onApply={(values) => {
              selected.onChange(values);
              backToFilters();
            }} />
        )}
      </div>
    </dialog>
  );
}
