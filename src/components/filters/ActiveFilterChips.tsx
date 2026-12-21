import type { CatalogQueryState } from '@/hooks/useCatalogQueryState';
import type { CatalogFilterAttributeResponse } from '@/api/types';
import { FilterChips, type FilterChipItem } from './FilterChips';

export function ActiveFilterChips({ state, filters, inline = false }: {
  state: CatalogQueryState;
  filters: CatalogFilterAttributeResponse[];
  inline?: boolean;
}) {
  const chips: FilterChipItem[] = [];
  function addRange(title: string, min: string, max: string) {
    if (state.searchParams.get(min) || state.searchParams.get(max)) {
      chips.push({ key: min, title, clear: () => state.updateParams({ [min]: undefined, [max]: undefined }) });
    }
  }

  function addOption(key: string, title: string, count: number) {
    if (count > 0) chips.push({ key, title, count, clear: () => state.updateParams({ [key]: undefined }) });
  }

  addOption('categoryIds', 'Категория', state.categoryIds.length);
  addRange('Цена', 'priceMin', 'priceMax');
  addOption('brandIds', 'Бренд', state.brandIds.length);

  for (const attribute of filters) {
    if (attribute.type === 'NUMBER') {
      addRange(attribute.name, `${attribute.slug}_min`, `${attribute.slug}_max`);
    } else if (attribute.type === 'OPTION') {
      addOption(attribute.slug, attribute.name, (state.attributeFilters[attribute.slug] ?? '').split('|').filter(Boolean).length);
    } else if (state.attributeFilters[attribute.slug] !== undefined) {
      chips.push({ key: attribute.slug, title: attribute.name, clear: () => state.updateParams({ [attribute.slug]: undefined }) });
    }
  }

  return <FilterChips items={chips} label="Выбранные фильтры" inline={inline} />;
}
