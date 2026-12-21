import { useEffect, useRef, useState } from 'react';
import { ChevronLeftIcon } from '@/components/ui/icons';
import { Button } from '@/components/ui/Button';
import { FilterChips } from './FilterChips';
import { OptionValues, searchOptionValues } from './OptionValues';
import type { FilterOption } from './filterModel';

export function MobileOptionScreen({ option, onBack, onApply }: {
  option: FilterOption;
  onBack: () => void;
  onApply: (values: string[]) => void;
}) {
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState(option.selected);
  const backRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { backRef.current?.focus(); }, []);

  return (
    <>
      <div className="mobile-filters__header">
        <div className="mobile-filters__heading">
          <button ref={backRef} type="button" className="touch-target" aria-label="Назад к фильтрам" onClick={onBack}>
            <ChevronLeftIcon width={20} height={20} />
          </button>
          <h2>{option.title}</h2>
          {draft.length > 0 && (
            <button type="button" className="mobile-filters__reset" onClick={() => setDraft([])}>
              Сбросить всё
            </button>
          )}
        </div>
        <input type="search" className="filter-text-input" aria-label={`Поиск: ${option.title}`}
          placeholder="Поиск" value={search} onChange={(event) => setSearch(event.target.value)} />
        <FilterChips inline label="Выбранные значения" items={draft.map((value) => {
          const label = option.values.find((item) => item.value === value)?.label ?? value;
          return {
            key: value,
            title: label,
            removeLabel: `Снять выбор: ${label}`,
            clear: () => setDraft((current) => current.filter((item) => item !== value)),
          };
        })} />
      </div>
      <div className="mobile-filters__body">
        <OptionValues values={searchOptionValues(option.values, search)} selected={draft} onChange={setDraft} />
      </div>
      <div className="filter-mobile-bar">
        <Button className="filter-mobile-bar__apply" onClick={() => onApply(draft)}>Применить</Button>
      </div>
    </>
  );
}
