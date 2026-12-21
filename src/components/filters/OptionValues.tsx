import type { OptionSelection, OptionValue } from './filterModel';

export function OptionValues({ values, selected, onChange }: {
  values: OptionValue[];
  selected: string[];
  onChange: (values: OptionSelection) => void;
}) {
  const selectedSet = new Set(selected);
  return (
    <div className="filter-option-values">
      {values.map((option) => (
        <label key={option.value} className="filter-option-values__row">
          <input type="checkbox" checked={selectedSet.has(option.value)} onChange={(event) => {
            const checked = event.target.checked;
            onChange((current) => checked
              ? [...new Set([...current, option.value])]
              : current.filter((value) => value !== option.value));
          }} />
          <span>{option.label}</span>
        </label>
      ))}
      {values.length === 0 && <p className="filter-option-values__empty">Ничего не найдено</p>}
    </div>
  );
}

export function searchOptionValues(values: OptionValue[], search: string) {
  const normalized = search.trim().toLocaleLowerCase('ru');
  return values.filter((option) => option.label.toLocaleLowerCase('ru').includes(normalized));
}
