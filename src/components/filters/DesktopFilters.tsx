import { FilterFields } from './FilterFields';
import { OptionFilter } from './OptionFilter';
import { FilterResult, type FilterResultState } from './FilterResult';
import type { FilterData, FilterOption } from './filterModel';

export function DesktopFilters(props: FilterData & FilterResultState & { options: FilterOption[] }) {
  return (
    <aside className="desktop-filters" aria-label="Фильтры">
      <div className="desktop-filters__body">
        <FilterFields {...props} renderOption={(option) => <OptionFilter key={option.key} option={option} />} />
      </div>
      <FilterResult {...props} />
    </aside>
  );
}
