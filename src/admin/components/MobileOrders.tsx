import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { OrderStatus } from '@/api/types';
import { useAdminOrderList } from '@/queries/adminOrders';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { ORDER_STATUSES } from '@/utils/orderLabels';
import { StoreSelect } from './StoreSelect';
import { OrderCard } from './OrderCard';
import { useOrderClock } from './useOrderClock';

export function MobileOrders({ enabled }: { enabled: boolean }) {
  const now = useOrderClock(enabled);
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const query = useSearchParams()?.toString();
  const searchParams = new URLSearchParams(query);
  const status = ORDER_STATUSES.find(({ value }) => value === searchParams.get('status'))?.value ?? 'NEW';
  const storeId = Number(searchParams.get('storeId')) || undefined;
  const pageParam = Number(searchParams.get('page'));
  const page = Number.isSafeInteger(pageParam) && pageParam > 0 ? pageParam - 1 : 0;
  const { data, isLoading, isError, refetch } = useAdminOrderList({ status, page, storeId }, enabled);

  function commit(next: URLSearchParams) {
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function selectStatus(next: OrderStatus) {
    const params = new URLSearchParams(query);
    params.set('status', next);
    params.delete('page');
    commit(params);
  }

  function setPage(nextPage: number) {
    const params = new URLSearchParams(query);
    if (nextPage <= 0) params.delete('page');
    else params.set('page', String(nextPage + 1));
    commit(params);
  }

  return (
    <div className="orders-page__mobile">
      <StoreSelect id="mobile-store-filter" filter value={storeId?.toString() ?? ''} onChange={(value) => {
        const params = new URLSearchParams(query);
        if (value) params.set('storeId', value);
        else params.delete('storeId');
        params.delete('page');
        commit(params);
      }} />
      <div className="orders-page__statuses" role="tablist" aria-label="Статус заказа">
        {ORDER_STATUSES.map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            data-status={option.value}
            aria-selected={status === option.value}
            className={`orders-page__status ${status === option.value ? 'orders-page__status--current' : ''}`}
            onClick={() => selectStatus(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {isError && <ErrorState description="Не удалось загрузить заказы." onRetry={refetch} />}

      {!isError && (
        <div className="admin-table-wrap orders-page__results">
          <ul className="orders-page__cards" aria-label="Заказы">
            {data?.content.map((order) => (
              <OrderCard key={order.id} order={order} now={now} />
            ))}
          </ul>
          {!isLoading && data?.content.length === 0 && (
            <div className="admin-empty">Заказов с этим статусом нет.</div>
          )}
        </div>
      )}

      {data && <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  );
}
