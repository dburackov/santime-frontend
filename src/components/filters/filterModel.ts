import type { BrandResponse, CatalogFilterAttributeResponse, SearchCategoryFacetResponse } from '@/api/types';
import type { CatalogQueryState } from '@/hooks/useCatalogQueryState';

export interface OptionValue {
  value: string;
  label: string;
}

export type OptionSelection = string[] | ((selected: string[]) => string[]);

export interface FilterOption {
  key: string;
  title: string;
  values: OptionValue[];
  selected: string[];
  onChange: (values: OptionSelection) => void;
  onClear: () => void;
}

export interface FilterData {
  filters: CatalogFilterAttributeResponse[];
  brands: BrandResponse[];
  categories?: SearchCategoryFacetResponse[];
  state: CatalogQueryState;
}

export function getOptionFilters({ filters, brands, categories, state }: FilterData): FilterOption[] {
  function option(key: string, title: string, values: OptionValue[], selected: string[], separator: string): FilterOption {
    return {
      key,
      title,
      values,
      selected,
      onChange: (next) => state.updateParams((params) => {
        const previous = (params.get(key) ?? '').split(separator).filter(Boolean);
        const values = typeof next === 'function' ? next(previous) : next;
        return { [key]: values.join(separator) || undefined };
      }, { debounce: true }),
      onClear: () => state.updateParams({ [key]: undefined }),
    };
  }

  return [
    option('categoryIds', 'Категория', (categories ?? []).map((item) => ({ value: String(item.id), label: item.name })), state.categoryIds.map(String), ','),
    option('brandIds', 'Бренд', brands.map((item) => ({ value: String(item.id), label: item.name })), state.brandIds.map(String), ','),
    ...filters.filter((attribute) => attribute.type === 'OPTION').map((attribute) => option(
      attribute.slug,
      attribute.name,
      (attribute.options ?? []).map(({ value }) => ({ value, label: value })),
      (state.attributeFilters[attribute.slug] ?? '').split('|').filter(Boolean),
      '|',
    )),
  ].filter((item) => item.values.length > 0 || item.selected.length > 0);
}
