import type { CatalogQueryState } from '@/hooks/useCatalogQueryState';
import { RangeFields } from './RangeFields';

export function PriceRangeFilter({ state }: { state: CatalogQueryState }) {
  return <RangeFields title="Цена" minKey="priceMin" maxKey="priceMax" minPlaceholder="От" maxPlaceholder="До" state={state} />;
}
