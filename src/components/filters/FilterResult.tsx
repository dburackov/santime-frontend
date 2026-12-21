import { useEffect, useRef, useState } from 'react';
import { CloseIcon } from '@/components/ui/icons';
import { formatFoundProducts } from '@/utils/plural';
import type { CatalogQueryState } from '@/hooks/useCatalogQueryState';

export interface FilterResultState {
  resultCount?: number;
  busy: boolean;
  error: boolean;
  onRetry: () => void;
}

export function FilterResult({ state, resultCount, busy, error, onRetry }: FilterResultState & {
  state: CatalogQueryState;
}) {
  const [confirming, setConfirming] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const confirm = confirming && state.hasActiveFilters;
  if (confirming && !state.hasActiveFilters) setConfirming(false);

  function cancelTimeout() {
    if (timeout.current !== null) {
      clearTimeout(timeout.current);
      timeout.current = null;
    }
  }

  function scheduleTimeout() {
    if (!confirm || timeout.current !== null) return;
    timeout.current = setTimeout(() => {
      timeout.current = null;
      setConfirming(false);
    }, 2000);
  }

  useEffect(() => () => {
    if (timeout.current !== null) clearTimeout(timeout.current);
  }, []);

  return (
    <div className={`filter-result${confirm ? ' filter-result--confirm' : ''}${busy ? ' filter-result--busy' : ''}`}
      onFocus={cancelTimeout}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) scheduleTimeout();
      }}>
      <div className="filter-result__surface">
        <span className="filter-result__count" role="status" aria-hidden={confirm}>
          {error ? 'Не удалось загрузить' : busy ? 'Обновляем товары…' : resultCount !== undefined ? formatFoundProducts(resultCount) : 'Товары'}
        </span>
        {!confirm && error && (
          <button type="button" className="filter-result__retry" onClick={onRetry}>Повторить</button>
        )}
        {state.hasActiveFilters && (
          <button type="button" className="filter-result__reset" aria-label="Сбросить фильтры"
            onPointerEnter={(event) => {
              if (event.pointerType !== 'touch') cancelTimeout();
            }}
            onPointerLeave={(event) => {
              if (event.pointerType !== 'touch') scheduleTimeout();
            }}
            onClick={(event) => {
              if (confirm) {
                setConfirming(false);
                cancelTimeout();
                state.resetAllFilters();
              } else {
                cancelTimeout();
                event.currentTarget.focus();
                setConfirming(true);
              }
            }}>
            {confirm ? <span className="filter-result__confirm-label">Сбросить фильтры</span> : <CloseIcon width={20} height={20} />}
          </button>
        )}
      </div>
    </div>
  );
}
