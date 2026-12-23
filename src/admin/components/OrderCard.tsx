import { StoreName } from '@/admin/components/StoreSelect';
import Link from 'next/link';
import type { DragEvent, MouseEvent } from 'react';
import type { OrderResponse } from '@/api/types';
import { CopyValue } from '@/components/ui/CopyValue';
import { Price } from '@/components/ui/Price';
import { deliveryMethodLabel, formatOrderAddress, formatOrderAge, formatOrderCreatedAt } from '@/utils/orderLabels';

export interface BoardCardDrag {
  orderId?: number;
  pendingId?: number;
  blocked: boolean;
  onStart: (event: DragEvent<HTMLLIElement>, order: OrderResponse) => void;
  onEnd: () => void;
}

export function followOrderLink(event: MouseEvent<HTMLElement>) {
  if (event.target instanceof Element && event.target.closest('a, button')) return;
  const link = event.currentTarget.querySelector('a');
  link?.focus();
  link?.click();
}

interface OrderCardProps {
  order: OrderResponse;
  now: number;
  board?: BoardCardDrag & { href: string };
}

export function OrderCard({ order, now, board }: OrderCardProps) {
  const address = formatOrderAddress(order);
  const delivery = deliveryMethodLabel(order.deliveryMethod);

  return (
    <li
      className="orders-page__card"
      draggable={board ? !board.blocked : undefined}
      data-dragging={board?.orderId === order.id ? '' : undefined}
      data-moving={board?.pendingId === order.id ? '' : undefined}
      onDragStart={board ? (event) => board.onStart(event, order) : undefined}
      onDragEnd={board?.onEnd}
      onClick={board ? followOrderLink : undefined}
    >
      <div className="orders-page__card-heading">
        <Link href={board?.href ?? `/admin/orders/${order.id}`} scroll={board ? false : undefined}
          prefetch={board ? false : undefined} draggable={board ? false : undefined}>Заказ №{order.id}</Link> <StoreName id={order.storeId} />
        <Price value={order.totalPrice} size="sm" />
      </div>
      <div>{order.firstName} {order.lastName}</div>
      <div className="orders-page__delivery">{delivery}</div>
      {(!board || order.status === 'READY') && order.deliveryMethod !== 'PICKUP' && (
        address ? <CopyValue value={address} title="Скопировать адрес" /> : <div>Адрес не указан</div>
      )}
      <div className="orders-page__card-footer">
        <span>
          <time className="mono-num" dateTime={order.createdAt}>{formatOrderCreatedAt(order.createdAt, 'short')}</time>
          {' '}({formatOrderAge(order.createdAt, now)})
        </span>
      </div>
    </li>
  );
}
