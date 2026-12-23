import { useQuery } from '@tanstack/react-query';
import { REFERENCE_STALE_TIME } from '@/queries/staleTimes';
import { listStores } from '@/api/admin';
import { Select } from '@/components/ui/Select';

export function useStores() {
  const { data = [] } = useQuery({ queryKey: ['admin-stores'], queryFn: listStores, staleTime: REFERENCE_STALE_TIME });
  return data;
}

export function StoreName({ id }: { id: number }) {
  return <span>{useStores().find((store) => store.id === id)?.name}</span>;
}

interface StoreSelectProps {
  value: string;
  onChange: (value: string) => void;
  filter?: boolean;
  id?: string;
  disabled?: boolean;
}

export function StoreSelect({ value, onChange, filter, disabled, id }: StoreSelectProps) {
  const options = useStores().map(({ id, name }) => ({ value: String(id), label: name }));
  if (filter) options.unshift({ value: '', label: 'Все магазины' });
  return (
    <div className="admin-form-field">
      {!filter && <label htmlFor="admin-store">Магазин</label>}
      <Select id={id ?? (filter ? 'store-filter' : 'admin-store')} ariaLabel="Магазин" options={options}
        disabled={disabled} value={value} onChange={onChange} portal />
    </div>
  );
}
