import type { CatalogFilterAttributeResponse } from '@/api/types';
import type { CatalogQueryState } from '@/hooks/useCatalogQueryState';
import { FilterBlock } from './FilterBlock';

export function BooleanFilter({ attribute, state }: {
  attribute: CatalogFilterAttributeResponse;
  state: CatalogQueryState;
}) {
  const value = state.attributeFilters[attribute.slug];

  return (
    <FilterBlock title={attribute.name} active={value !== undefined}
      onClear={() => state.updateParams({ [attribute.slug]: undefined })}>
      <div className="filter-boolean" role="group" aria-label={attribute.name}>
        {(['true', 'false'] as const).map((option) => (
          <button key={option} type="button" aria-pressed={value === option}
            onClick={() => state.updateParams((params) => ({ [attribute.slug]: params.get(attribute.slug) === option ? undefined : option }))}>
            {option === 'true' ? 'Да' : 'Нет'}
          </button>
        ))}
      </div>
    </FilterBlock>
  );
}
