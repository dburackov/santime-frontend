import type { ReactNode } from 'react';
import { CloseIcon } from '@/components/ui/icons';
import './Filters.css';

export function FilterBlock({ title, active, onClear, children }: {
  title: string;
  active: boolean;
  onClear: () => void;
  children: ReactNode;
}) {
  return (
    <div className="filter-block">
      <div className="filter-block__title">
        <span>{title}</span>
        {active && (
          <button type="button" className="filter-block__clear" aria-label={`Сбросить: ${title}`} onClick={onClear}>
            <CloseIcon width={16} height={16} />
          </button>
        )}
      </div>
      {children}
    </div>
  );
}
