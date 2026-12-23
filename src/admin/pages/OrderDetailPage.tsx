'use client';

import { StoreName } from '@/admin/components/StoreSelect';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRouteParams } from '@/hooks/useRouteParams';
import '@/admin/admin.css';
import '@/components/filters/Filters.css';
import './OrderDetailPage.css';
import { useAdminOrder, useDeleteAdminOrder, useMoveAdminOrder } from '@/queries/adminOrders';
import type { OrderResponse, OrderStatus } from '@/api/types';
import { ConfirmDialog } from '@/admin/components/ConfirmDialog';
import { OrderStatusConfirmDialog } from '@/admin/components/OrderStatusConfirmDialog';
import { OrderEditDialog } from '@/admin/components/OrderEditDialog';
import { PrintReceiptButton } from '@/admin/components/PrintReceiptButton';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Price } from '@/components/ui/Price';
import { ProductPhoto } from '@/components/ui/ProductPhoto';
import { Select } from '@/components/ui/Select';
import { formError } from '@/admin/formErrors';
import { CopyValue } from '@/components/ui/CopyValue';
import { EditIcon } from '@/components/ui/icons';
import {
  ARCHIVE_ORDER_STATUSES,
  ORDER_STATUSES,
  formatOrderAddress,
  formatOrderCreatedAt,
  orderConfirmationSendsEmail,
  deliveryMethodLabel,
  paymentMethodLabel,
} from '@/utils/orderLabels';

export function OrderDetailPage() {
  const { orderId: orderIdParam } = useRouteParams<{ orderId: string }>();
  return <OrderDetails orderId={Number(orderIdParam)} />;
}

export function OrderDetails({ orderId, onClose }: { orderId: number; onClose?: () => void }) {
  const router = useRouter();
  const { data: order, isPending, isError, refetch } = useAdminOrder(orderId);
  const [statusConfirmation, setStatusConfirmation] = useState<'CONFIRMED' | 'CANCELLED' | null>(null);
  const statusMutation = useMoveAdminOrder(() => setStatusConfirmation(null));

  const [confirmDelete, setConfirmDelete] = useState(false);
  const deleteMutation = useDeleteAdminOrder(orderId, () => {
    if (onClose) onClose();
    else router.replace('/admin/orders');
  });

  const [editingOrder, setEditingOrder] = useState<OrderResponse | null>(null);
  const [receiptError, setReceiptError] = useState<unknown>(null);
  const isArchived = ARCHIVE_ORDER_STATUSES.some(({ value }) => value === order?.status);

  function changeStatus(status: OrderStatus) {
    if (!order || order.status === status || statusMutation.isPending || editingOrder) return;
    statusMutation.reset();
    if ((status === 'CONFIRMED' && orderConfirmationSendsEmail(order)) || (onClose && status === 'CANCELLED')) {
      setStatusConfirmation(status);
    } else {
      statusMutation.mutate({ order, status });
    }
  }

  const address = order ? formatOrderAddress(order) : '';

  if (isError) {
    return (
      <div className={onClose ? undefined : 'admin-page'}>
        <ErrorState description="Не удалось загрузить заказ." onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className={onClose ? 'order-detail order-detail--embedded' : 'admin-page order-detail'}>
      {!onClose && (
        <Breadcrumbs items={[{ label: 'Заказы', to: '/admin/orders' }, { label: `№${orderId}` }]} />
      )}

      <div className="admin-page__header">
        {!onClose && <h1>Заказ №{orderId}</h1>}
        {order && (
          <div className="order-detail__header-actions">
            <fieldset className="order-detail__status" data-status={order.status} disabled={Boolean(editingOrder) || statusMutation.isPending}>
              <Select
                id="order-header-status"
                ariaLabel="Статус заказа"
                options={ORDER_STATUSES}
                value={order.status}
                portal={Boolean(onClose)}
                onChange={(value) => changeStatus(value as OrderStatus)}
              />
            </fieldset>
            <PrintReceiptButton orderId={order.id} onError={setReceiptError} />
            <Button size="sm" onClick={() => setEditingOrder(order)} disabled={isArchived || statusMutation.isPending}
              title="Редактировать заказ" aria-label="Редактировать заказ">
              <EditIcon width={16} height={16} />
            </Button>
          </div>
        )}
      </div>

      {isPending && <p role="status">Загрузка заказа…</p>}
      {!statusConfirmation && statusMutation.isError && (
        <div className="admin-banner-error" role="alert">{formError(statusMutation.error)}</div>
      )}
      {receiptError != null && <div className="admin-banner-error">{formError(receiptError)}</div>}

      {order && (
        <div className="order-detail__grid">
          <section className="order-detail__section">
            <h2>Клиент</h2>
            <dl className="order-detail__fields">
              <div>
                <dt>Имя</dt>
                <dd>
                  {order.firstName} {order.lastName}
                </dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{order.email ? <a href={`mailto:${order.email}`}>{order.email}</a> : '—'}</dd>
              </div>
              <div>
                <dt>Телефон</dt>
                <dd>{order.phone ? <a href={`tel:${order.phone.replace(/[^+\d]/g, '')}`}>{order.phone}</a> : '—'}</dd>
              </div>
              <div>
                <dt>Адрес доставки</dt>
                <dd>{address ? <CopyValue value={address} title="Скопировать адрес" /> : '—'}</dd>
              </div>
              <div>
                <dt>Оплата</dt>
                <dd>{paymentMethodLabel(order.paymentMethod)}</dd>
              </div>
              <div>
                <dt>Доставка</dt>
                <dd>{deliveryMethodLabel(order.deliveryMethod)}</dd>
              </div>
              <div>
                <dt>Комментарий</dt>
                <dd>{order.comment ?? '—'}</dd>
              </div>
              <div>
                <dt>Создан</dt>
                <dd className="mono-num">{formatOrderCreatedAt(order.createdAt, 'short')}</dd>
                <dt>Магазин</dt>
                <dd><StoreName id={order.storeId} /></dd>
              </div>
            </dl>
          </section>

          <section className="order-detail__section">
            <h2>Состав заказа</h2>
            <div className="admin-table-wrap order-detail__items">
              <table className="admin-table">
                <colgroup>
                  <col className="order-detail__col--product" />
                  <col className="order-detail__col--sku" />
                  <col className="order-detail__col--price" />
                  <col className="order-detail__col--quantity" />
                  <col className="order-detail__col--total" />
                </colgroup>
                <thead>
                  <tr>
                    <th>Товар</th>
                    <th>Артикул</th>
                    <th>Цена</th>
                    <th>Кол-во</th>
                    <th>Сумма</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="order-detail__item-product">
                          <ProductPhoto key={item.image?.fallback} image={item.image} alt="" size="menu" />
                          <span>{item.productName}</span>
                        </div>
                      </td>
                      <td><CopyValue value={item.sku} title="Скопировать артикул" /></td>
                      <td className="order-detail__item-price">
                        <Price value={item.salePrice ?? item.price} oldValue={item.price}
                          highlightDiscount={false} size="sm" />
                      </td>
                      <td className="order-detail__quantity mono-num">{item.quantity}</td>
                      <td>
                        <Price value={item.lineTotal ?? item.price * item.quantity}
                          oldValue={(item.discountAmount ?? 0) > 0 ? item.price * item.quantity : null}
                          highlightDiscount={false} size="sm" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="order-detail__summary">
              <div className="order-detail__line">
                <span>Товары</span>
                <Price value={order.subtotal} size="sm" />
              </div>
              {/* Строку показываем при любом снапшоте кода, даже с нулевой скидкой:
                  «промокод был, но ничего не дал» — тоже ответ на вопрос админа. */}
              {order.promoCode && (
                <div className="order-detail__line order-detail__line--discount">
                  <span>
                    Промокод <span className="order-detail__promo-code">{order.promoCode}</span>
                  </span>
                  <span className="order-detail__discount-value">
                    −<Price value={order.discountAmount} size="sm" />
                  </span>
                </div>
              )}
              <div className="order-detail__total">
                <span>Итого</span>
                <Price value={order.totalPrice} size="lg" />
              </div>
            </div>
          </section>
        </div>
      )}

      {editingOrder && (
        <OrderEditDialog order={editingOrder} embedded={Boolean(onClose)} hidden={confirmDelete}
          onClose={() => setEditingOrder(null)}
          onDelete={() => {
            deleteMutation.reset();
            setConfirmDelete(true);
          }} />
      )}
      <ConfirmDialog
        open={confirmDelete}
        title={`Удалить заказ №${orderId}?`}
        description="Заказ и все его позиции будут удалены безвозвратно."
        confirmLabel="Удалить заказ"
        error={formError(deleteMutation.error)}
        isPending={deleteMutation.isPending || deleteMutation.isSuccess}
        onCancel={() => {
          if (!deleteMutation.isPending && !deleteMutation.isSuccess) setConfirmDelete(false);
        }}
        onConfirm={() => deleteMutation.mutate()}
      />
      {order && statusConfirmation && (
        <OrderStatusConfirmDialog
          orderId={orderId}
          status={statusConfirmation}
          pending={statusMutation.isPending}
          error={formError(statusMutation.error)}
          onConfirm={() => statusMutation.mutate({ order, status: statusConfirmation })}
          onCancel={() => {
            if (statusMutation.isPending) return;
            statusMutation.reset();
            setStatusConfirmation(null);
          }}
        />
      )}
    </div>
  );
}
