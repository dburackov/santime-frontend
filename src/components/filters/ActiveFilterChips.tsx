import type { CatalogQueryState } from '@/hooks/useCatalogQueryState';
import type { CatalogFilterAttributeResponse } from '@/api/types';
import { FilterChips, type FilterChipItem } from './FilterChips';
import type { FilterOption } from './filterModel';

export function ActiveFilterChips({ state, filters, options, inline = false, onOpenOption }: {
  state: CatalogQueryState;
  filters: CatalogFilterAttributeResponse[];
  options: FilterOption[];
  inline?: boolean;
  onOpenOption?: (key: string, trigger: HTMLButtonElement) => void;
}) {
  const chips: FilterChipItem[] = [];
  function addRange(title: string, min: string, max: string, unit?: string | null) {
    const from = state.searchParams.get(min);
    const to = state.searchParams.get(max);
    if (!from && !to) return;
    const range = from && to ? `${from}-${to}` : from ? `от ${from}` : `до ${to}`;
    const measure = unit?.trim();
    const suffix = `, ${measure}`;
    const name = measure && title.trimEnd().toLocaleLowerCase('ru').endsWith(suffix.toLocaleLowerCase('ru'))
      ? title.trimEnd().slice(0, -suffix.length)
      : title;
    chips.push({
      key: min,
      title: `${name} ${range}${measure ? ` ${measure}` : ''}`,
      clear: () => state.updateParams({ [min]: undefined, [max]: undefined }),
    });
  }

  function addOption(key: string, title: string, count: number) {
    if (count > 0) chips.push({
      key, title, count, option: options.find((option) => option.key === key),
      clear: () => state.updateParams({ [key]: undefined }),
    });
  }

  addOption('categoryIds', 'Категория', state.categoryIds.length);
  addRange('Цена', 'priceMin', 'priceMax');
  addOption('brandIds', 'Бренд', state.brandIds.length);

  for (const attribute of filters) {
    if (attribute.type === 'NUMBER') {
      addRange(attribute.name, `${attribute.slug}_min`, `${attribute.slug}_max`, attribute.unit);
    } else if (attribute.type === 'OPTION') {
      addOption(attribute.slug, attribute.name, (state.attributeFilters[attribute.slug] ?? '').split('|').filter(Boolean).length);
    } else if (state.attributeFilters[attribute.slug] !== undefined) {
      const title = state.attributeFilters[attribute.slug] === 'false' ? `${attribute.name}: нет` : attribute.name;
      chips.push({ key: attribute.slug, title, clear: () => state.updateParams({ [attribute.slug]: undefined }) });
    }
  }

  return <FilterChips items={chips} label="Выбранные фильтры" inline={inline} onOpenOption={onOpenOption} />;
}
