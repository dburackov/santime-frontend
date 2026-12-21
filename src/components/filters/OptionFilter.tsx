import { ChevronRightIcon } from '@/components/ui/icons';
import { FilterBlock } from './FilterBlock';
import { OptionDialogTrigger } from './OptionDialogTrigger';
import { OptionValues } from './OptionValues';
import type { FilterOption } from './filterModel';

export function OptionFilter({ option }: { option: FilterOption }) {
  return (
    <FilterBlock title={option.title} active={option.selected.length > 0} onClear={option.onClear}>
      <OptionValues values={option.values.slice(0, 5)} selected={option.selected} onChange={option.onChange} />
      {option.values.length > 5 && (
        <OptionDialogTrigger option={option} placement="sidebar" className="filter-option__more">
          Посмотреть все <ChevronRightIcon width={16} height={16} />
        </OptionDialogTrigger>
      )}
    </FilterBlock>
  );
}
