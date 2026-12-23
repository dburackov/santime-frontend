import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ARCHIVE_ORDER_STATUSES, DELIVERY_METHODS, PAYMENT_METHODS } from '@/utils/orderLabels';

import { StoreSelect } from './StoreSelect';

interface FilterValues {
  storeId: string;
  search: string;
  delivery: string;
  payment: string;
  archiveStatus: string;
  from: string;
  to: string;
}

interface OrderWorkspaceFiltersProps {
  archive: boolean;
  values: FilterValues;
  onSearchChange: (value: string) => void;
  onChange: (changes: Partial<Omit<FilterValues, 'search'>>) => void;
  onReset: () => void;
}

function DateFilter({ id, label, value, onChange }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [draft, setDraft] = useState<{ source: string; text: string } | null>(null);
  const [touched, setTouched] = useState(false);
  const text = draft?.source === value ? draft.text : value.split('-').reverse().join('.');
  const invalid = touched && text !== '' && !parseDate(text);

  return (
    <div className="orders-page__filter">
      <label htmlFor={id}>{label}</label>
      <input id={id} className="filter-text-input" type="text" placeholder="дд.мм.гггг" maxLength={10}
        value={text} aria-invalid={invalid || undefined} aria-describedby={invalid ? `${id}-error` : undefined}
        onBlur={() => setTouched(true)}
        onChange={(event) => {
          const next = event.target.value;
          setDraft({ source: value, text: next });
          if (next === '') onChange('');
          else {
            const date = parseDate(next);
            if (date) onChange(date);
          }
        }} />
      {invalid && <span className="admin-form-error" id={`${id}-error`}>Введите дату в формате дд.мм.гггг.</span>}
    </div>
  );
}

function parseDate(text: string) {
  const match = text.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!match || match[3] === '0000') return null;
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(iso + 'T') ? iso : null;
}

export function OrderWorkspaceFilters({ archive, values, onSearchChange, onChange, onReset }: OrderWorkspaceFiltersProps) {
  const [dateReset, setDateReset] = useState(0);

  return (
    <aside className="orders-page__filters" aria-label="Фильтры заказов">
      <div className="orders-page__filter">
        <label htmlFor="store-filter">Магазин</label>
        <StoreSelect filter value={values.storeId} onChange={(storeId) => onChange({ storeId })} />
      </div>
      <div className="orders-page__filter">
        <label htmlFor="orders-search">Номер или телефон</label>
        <input id="orders-search" className="filter-text-input" type="search" maxLength={50} value={values.search}
          onChange={(event) => onSearchChange(event.target.value)} />
      </div>
      <div className="orders-page__filter">
        <label htmlFor="orders-delivery-filter">Способ доставки</label>
        <select id="orders-delivery-filter" className="filter-text-input" value={values.delivery}
          onChange={(event) => onChange({ delivery: event.target.value })}>
          <option value="" />
          {DELIVERY_METHODS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <div className="orders-page__filter">
        <label htmlFor="orders-payment-filter">Оплата</label>
        <select id="orders-payment-filter" className="filter-text-input" value={values.payment}
          onChange={(event) => onChange({ payment: event.target.value })}>
          <option value="" />
          {PAYMENT_METHODS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {archive && (
        <>
          <div className="orders-page__filter">
            <label htmlFor="orders-archive-status">Статус</label>
            <select id="orders-archive-status" className="filter-text-input" value={values.archiveStatus}
              onChange={(event) => onChange({ archiveStatus: event.target.value })}>
              <option value="" />
              {ARCHIVE_ORDER_STATUSES.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <DateFilter key={`from-${dateReset}`} id="orders-archive-from" label="Создан с" value={values.from}
            onChange={(from) => onChange({ from })} />
          <DateFilter key={`to-${dateReset}`} id="orders-archive-to" label="Создан по" value={values.to}
            onChange={(to) => onChange({ to })} />
        </>
      )}
      <Button type="button" size="sm" variant="secondary" onClick={() => {
        setDateReset((value) => value + 1);
        onReset();
      }}>Сбросить</Button>
    </aside>
  );
}
