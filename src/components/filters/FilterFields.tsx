import type { ReactNode } from 'react';
import { PriceRangeFilter } from './PriceRangeFilter';
import { NumberRangeFilter } from './NumberRangeFilter';
import { BooleanFilter } from './BooleanFilter';
import type { FilterData, FilterOption } from './filterModel';

interface FilterFieldsProps extends FilterData {
  options: FilterOption[];
  renderOption: (option: FilterOption) => ReactNode;
}

export function FilterFields({ filters, state, options, renderOption }: FilterFieldsProps) {
  const category = options.find((option) => option.key === 'categoryIds');
  const brand = options.find((option) => option.key === 'brandIds');
  return (
    <>
      {category && renderOption(category)}
      <PriceRangeFilter state={state} />
      {brand && renderOption(brand)}
      {filters.map((attribute) => {
        switch (attribute.type) {
          case 'NUMBER':
            return <NumberRangeFilter key={attribute.slug} attribute={attribute} state={state} />;
          case 'BOOLEAN':
            return <BooleanFilter key={attribute.slug} attribute={attribute} state={state} />;
          case 'OPTION': {
            const option = options.find((item) => item.key === attribute.slug);
            return option ? renderOption(option) : null;
          }
        }
      })}
    </>
  );
}
