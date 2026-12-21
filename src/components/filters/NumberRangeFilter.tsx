import type { CatalogFilterAttributeResponse } from '@/api/types';
import type { CatalogQueryState } from '@/hooks/useCatalogQueryState';
import { RangeFields } from './RangeFields';

export function NumberRangeFilter({ attribute, state }: {
  attribute: CatalogFilterAttributeResponse;
  state: CatalogQueryState;
}) {
  const values = attribute.values ?? [];
  if (values.length === 0) return null;

  return (
    <RangeFields
      title={attribute.name}
      unit={attribute.unit ?? undefined}
      minKey={`${attribute.slug}_min`}
      maxKey={`${attribute.slug}_max`}
      minPlaceholder={values[0]}
      maxPlaceholder={values[values.length - 1]}
      state={state}
    />
  );
}
