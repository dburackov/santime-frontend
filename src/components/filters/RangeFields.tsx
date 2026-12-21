import type { CatalogQueryState } from '@/hooks/useCatalogQueryState';
import { FilterBlock } from './FilterBlock';

interface RangeFieldsProps {
  title: string;
  unit?: string;
  minKey: string;
  maxKey: string;
  minPlaceholder: string;
  maxPlaceholder: string;
  state: CatalogQueryState;
}

export function RangeFields({ title, unit, minKey, maxKey, minPlaceholder, maxPlaceholder, state }: RangeFieldsProps) {
  const min = state.searchParams.get(minKey) ?? '';
  const max = state.searchParams.get(maxKey) ?? '';
  const heading = unit && !title.trimEnd().toLocaleLowerCase('ru').endsWith(`, ${unit.toLocaleLowerCase('ru')}`)
    ? `${title}, ${unit}`
    : title;

  return (
    <FilterBlock title={heading} active={min !== '' || max !== ''}
      onClear={() => state.updateParams({ [minKey]: undefined, [maxKey]: undefined })}>
      <div className="filter-range">
        <input
          type="text"
          inputMode="decimal"
          className="filter-text-input"
          aria-label={`${title} от`}
          placeholder={minPlaceholder}
          value={min}
          onChange={(event) => state.updateParams({ [minKey]: event.target.value }, { debounce: true })}
        />
        <input
          type="text"
          inputMode="decimal"
          className="filter-text-input"
          aria-label={`${title} до`}
          placeholder={maxPlaceholder}
          value={max}
          onChange={(event) => state.updateParams({ [maxKey]: event.target.value }, { debounce: true })}
        />
      </div>
    </FilterBlock>
  );
}
