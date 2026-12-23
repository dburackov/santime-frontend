import type { ComponentProps } from 'react';
import { SearchableSelect } from './SearchableSelect';
import type { SearchableSelectOption } from './SearchableSelect';

export type SelectOption = SearchableSelectOption;

interface SelectProps {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  /** Текст на кнопке, пока значение не соответствует ни одному из options. */
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  id?: string;
  /** Открывать панель в портале — см. SearchableSelect. Используется в модалках админки. */
  portal?: boolean;
  /** Строка поиска в панели — включать для длинных списков (категории, атрибуты, бренды). */
  searchable?: boolean;
  searchPlaceholder?: string;
  panelAction?: ComponentProps<typeof SearchableSelect>['panelAction'];
}

/** Простой одиночный селект в стиле SearchableSelect — без чекбоксов/радио. */
export function Select({
  options,
  value,
  onChange,
  placeholder = '',
  disabled,
  ariaLabel,
  id,
  portal,
  searchable = false,
  searchPlaceholder,
  panelAction,
}: SelectProps) {
  const current = options.find((option) => option.value === value);

  return (
    <SearchableSelect
      id={id}
      options={options}
      disabled={disabled}
      selected={[value]}
      onChange={(values) => {
        if (values[0] !== undefined) onChange(values[0]);
      }}
      placeholder={current ? (current.summaryLabel ?? current.label) : placeholder}
      searchable={searchable}
      searchPlaceholder={searchPlaceholder}
      panelAction={panelAction}
      showIndicator={false}
      allowClear={false}
      ariaLabel={ariaLabel}
      portal={portal}
    />
  );
}
