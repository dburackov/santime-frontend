import type { CatalogFilterAttributeResponse } from '@/api/types';
import type { CatalogQueryState } from '@/hooks/useCatalogQueryState';
import { RangeFields } from './RangeFields';

export function NumberRangeFilter({ attribute, state }: {
  attribute: CatalogFilterAttributeResponse;
  state: CatalogQueryState;
}) {
  const { min, max } = attribute;
  if (min == null || max == null) return null;

  return (
    <RangeFields
      title={attribute.name}
      unit={attribute.unit ?? undefined}
      minKey={`${attribute.slug}_min`}
      maxKey={`${attribute.slug}_max`}
      minPlaceholder={min}
      maxPlaceholder={max}
      state={state}
    />
  );
}
