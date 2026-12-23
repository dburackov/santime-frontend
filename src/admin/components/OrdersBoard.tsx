import { useEffect, useMemo, useState } from 'react';
import type { DragEvent, HTMLAttributes } from 'react';
import type { OrderResponse, OrderStatus } from '@/api/types';
import { useAdminOrderColumn, useMoveAdminOrder } from '@/queries/adminOrders';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { CheckIcon, CloseIcon } from '@/components/ui/icons';
import { orderConfirmationSendsEmail, orderStatusLabel } from '@/utils/orderLabels';
import { formError } from '@/admin/formErrors';
import { OrderCard } from './OrderCard';
import type { BoardCardDrag } from './OrderCard';
import { OrderStatusConfirmDialog } from './OrderStatusConfirmDialog';
import { useOrderClock } from './useOrderClock';

const MOVE_FEEDBACK_MS = 4000;
const BOARD_COLUMNS: { value: OrderStatus; label: string }[] = [
  { value: 'NEW', label: 'Новые' },
  { value: 'CONFIRMED', label: 'Подтверждённые' },
  { value: 'READY', label: 'Готовы к выдаче' },
];

const FINISH_TARGETS = [
  { status: 'DELIVERED', label: 'Доставлен', Icon: CheckIcon },
  { status: 'CANCELLED', label: 'Отменить', Icon: CloseIcon },
] as const;

type ConfirmedMove = { order: OrderResponse; status: 'CONFIRMED' | 'CANCELLED' };
type DropZone = Pick<HTMLAttributes<HTMLElement>, 'onDragOver' | 'onDragLeave' | 'onDrop'> & {
  'data-drop-target'?: '';
};

function OrdersColumn({ status, label, enabled, storeId, deliveryMethod, paymentMethod, search, drag, dropZone, orderHref, now }: {
  enabled: boolean;
  status: OrderStatus;
  label: string;
  storeId?: number;
  deliveryMethod: string;
  paymentMethod: string;
  search: string;
  drag: BoardCardDrag;
  dropZone: DropZone;
  orderHref: (id: number) => string;
  now: number;
}) {
  const { data, isPending, isError, isFetching, isFetchingNextPage, isFetchNextPageError, hasNextPage, fetchNextPage, refetch } =
    useAdminOrderColumn({ status, storeId, deliveryMethod, paymentMethod, search }, enabled);
  const orders = useMemo(() => {
    const byId = new Map<number, OrderResponse>();
    for (const page of data?.pages ?? []) {
      for (const order of page.content) byId.set(order.id, order);
    }
    return Array.from(byId.values());
  }, [data]);
  const titleId = `orders-column-${status}`;

  return (
    <section
      className="orders-page__column"
      aria-labelledby={titleId}
      {...dropZone}
    >
      <header className="orders-page__column-header" data-status={status}>
        <h2 id={titleId}>{label}</h2>
        {data && <span className="orders-page__column-count mono-num">{data.pages[0].totalElements}</span>}
      </header>
      <div className="orders-page__column-body">
        {isPending && <p className="orders-page__column-message" role="status">Загрузка заказов…</p>}
        {isError && !data && <ErrorState description="Не удалось загрузить заказы." onRetry={() => refetch()} />}
        {data && (
          orders.length > 0 ? (
            <ul className="orders-page__cards" aria-labelledby={titleId}>
              {orders.map((order) => (
                <OrderCard key={order.id} order={order} now={now} board={{ ...drag, href: orderHref(order.id) }} />
              ))}
            </ul>
          ) : <p className="orders-page__column-message">Заказов нет</p>
        )}
        {isFetchNextPageError && <p className="admin-form-error" role="alert">Не удалось загрузить следующие заказы.</p>}
        {hasNextPage && (
          <Button type="button" size="sm" variant="secondary" disabled={isFetching} onClick={() => fetchNextPage()}>
            {isFetchingNextPage ? 'Загрузка…' : isFetchNextPageError ? 'Повторить попытку' : 'Показать ещё'}
          </Button>
        )}
      </div>
    </section>
  );
}

export function OrdersBoard({ enabled, storeId, deliveryMethod, paymentMethod, search, orderHref }: {
  enabled: boolean;
  storeId?: number;
  deliveryMethod: string;
  paymentMethod: string;
  search: string;
  orderHref: (id: number) => string;
}) {
  const now = useOrderClock(enabled);
  const [draggedOrder, setDraggedOrder] = useState<OrderResponse | null>(null);
  const [dropTarget, setDropTarget] = useState<OrderStatus | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmedMove | null>(null);

  const move = useMoveAdminOrder(() => setConfirmation(null));

  const { isSuccess: moveSucceeded, reset: resetMove } = move;
  useEffect(() => {
    if (!moveSucceeded) return;
    const timeout = window.setTimeout(resetMove, MOVE_FEEDBACK_MS);
    return () => window.clearTimeout(timeout);
  }, [moveSucceeded, resetMove]);

  function startDrag(event: DragEvent<HTMLLIElement>, order: OrderResponse) {
    if (move.isPending || confirmation) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(order.id));
    move.reset();
    setDraggedOrder(order);
  }

  function endDrag() {
    setDraggedOrder(null);
    setDropTarget(null);
  }

  function drop(event: DragEvent<HTMLElement>, status: OrderStatus) {
    if (!draggedOrder || status === draggedOrder.status || move.isPending) return;
    event.preventDefault();
    const next = { order: draggedOrder, status };
    endDrag();
    if (status === 'CANCELLED' || (status === 'CONFIRMED' && orderConfirmationSendsEmail(draggedOrder))) {
      setConfirmation({ ...next, status });
    } else {
      move.mutate(next);
    }
  }

  function dropZone(status: OrderStatus): DropZone {
    return {
      'data-drop-target': dropTarget === status ? '' : undefined,
      onDragOver: (event) => {
        if (!draggedOrder || draggedOrder.status === status || move.isPending) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setDropTarget(status);
      },
      onDragLeave: (event) => {
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
        setDropTarget((target) => target === status ? null : target);
      },
      onDrop: (event) => drop(event, status),
    };
  }

  function cancelConfirmation() {
    if (move.isPending) return;
    setConfirmation(null);
    move.reset();
  }

  return (
    <div className="orders-page__board-panel">
      {!confirmation && move.isError && (
        <div className="admin-banner-error" role="alert">{formError(move.error)}</div>
      )}
      <div className="orders-page__board" aria-busy={move.isPending}>
        {BOARD_COLUMNS.map(({ value, label }) => (
          <OrdersColumn
            key={value}
            status={value}
            label={label}
            enabled={enabled}
            storeId={storeId} deliveryMethod={deliveryMethod}
            paymentMethod={paymentMethod}
            search={search}
            orderHref={orderHref}
            now={now}
            drag={{
              orderId: draggedOrder?.id,
              pendingId: move.isPending ? move.variables?.order.id : undefined,
              blocked: move.isPending || confirmation !== null,
              onStart: startDrag,
              onEnd: endDrag,
            }}
            dropZone={dropZone(value)}
          />
        ))}
      </div>
      {draggedOrder && (
        <div className="orders-page__finish-targets">
          {FINISH_TARGETS.map(({ status, label, Icon }) => (
            <div key={status} className="orders-page__finish-target" data-status={status}
              {...dropZone(status)}>
              <span className="orders-page__finish-icon"><Icon aria-hidden="true" /></span>
              {label}
            </div>
          ))}
        </div>
      )}
      <div className="orders-page__move-feedback" role="status">
        {move.data && moveSucceeded && (
          <p>Заказ №{move.data.id} перенесён в «{orderStatusLabel(move.data.status)}».</p>
        )}
      </div>
      {confirmation && enabled && (
        <OrderStatusConfirmDialog
          orderId={confirmation.order.id}
          status={confirmation.status}
          pending={move.isPending}
          error={formError(move.error)}
          onConfirm={() => move.mutate(confirmation)}
          onCancel={cancelConfirmation}
        />
      )}
    </div>
  );
}
