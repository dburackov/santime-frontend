'use client';

import { StoreName } from '@/admin/components/StoreSelect';
import Link from 'next/link';
import type { ListOrdersParams } from '@/api/admin';
import { useAdminOrderList } from '@/queries/adminOrders';
import { followOrderLink } from './OrderCard';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { Price } from '@/components/ui/Price';
import { deliveryMethodLabel, formatOrderCreatedAt, orderStatusLabel } from '@/utils/orderLabels';

interface OrderArchiveProps {
  enabled: boolean;
  filters: Pick<ListOrdersParams, 'storeId' | 'status' | 'search' | 'paymentMethod' | 'deliveryMethod'> & {
    from: string;
    to: string;
    page: number;
  };
  onPageChange: (page: number) => void;
  orderHref: (id: number) => string;
}

export function OrderArchive({ enabled, filters, onPageChange, orderHref }: OrderArchiveProps) {
  const { from, to, page } = filters;
  const invalidPeriod = from !== '' && to !== '' && from > to;
  const { data, isPending, isError, refetch } = useAdminOrderList({ ...filters, archive: true }, enabled && !invalidPeriod);

  return (
    <>
      {invalidPeriod ? (
        <p className="admin-form-error" role="alert">Начало периода должно быть раньше окончания.</p>
      ) : isError ? (
        <ErrorState description="Не удалось загрузить архив." onRetry={refetch} />
      ) : isPending ? (
        <p className="orders-page__column-message" role="status">Загрузка архива…</p>
      ) : data.content.length > 0 ? (
        <>
          <div className="admin-table-wrap orders-page__archive-table">
            <table className="admin-table" aria-label="Архив заказов">
              <thead>
                <tr>
                  <th>Заказ</th>
                  <th>Клиент</th>
                  <th>Статус</th>
                  <th>Получение</th>
                  <th>Сумма</th>
                  <th>Создан</th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((order) => (
                  <tr key={order.id} className="orders-page__archive-row" onClick={followOrderLink}>
                    <td><Link className="admin-table__link-btn" href={orderHref(order.id)} prefetch={false} scroll={false}>№{order.id}</Link> <StoreName id={order.storeId} /></td>
                    <td>{order.firstName} {order.lastName}</td>
                    <td><span className="orders-page__archive-status" data-status={order.status}>{orderStatusLabel(order.status)}</span></td>
                    <td>{deliveryMethodLabel(order.deliveryMethod)}</td>
                    <td><Price value={order.totalPrice} size="sm" /></td>
                    <td className="mono-num">{formatOrderCreatedAt(order.createdAt, 'short')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={data.totalPages} onChange={onPageChange} />
        </>
      ) : (
        <div className="admin-empty">
          <p>Заказов по этим условиям нет.</p>
          {page > 0 && (
            <Button type="button" size="sm" variant="secondary" onClick={() => onPageChange(Math.max(0, data.totalPages - 1))}>
              Вернуться к результатам
            </Button>
          )}
        </div>
      )}
    </>
  );
}
