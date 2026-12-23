'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import '@/admin/admin.css';
import '@/components/filters/Filters.css';
import './OrdersPage.css';
import { MobileOrders } from '@/admin/components/MobileOrders';
import { Modal } from '@/admin/components/Modal';
import { OrderArchive } from '@/admin/components/OrderArchive';
import { OrdersBoard } from '@/admin/components/OrdersBoard';
import { OrderWorkspaceFilters } from '@/admin/components/OrderWorkspaceFilters';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ARCHIVE_ORDER_STATUSES, DELIVERY_METHODS, PAYMENT_METHODS } from '@/utils/orderLabels';
import { OrderDetails } from './OrderDetailPage';

const DESKTOP_MEDIA = '(min-width: 768px)';

function subscribeToViewport(onChange: () => void) {
  const media = window.matchMedia(DESKTOP_MEDIA);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function orderWorkspaceHref(params: URLSearchParams, changes: Record<string, string>) {
  const next = new URLSearchParams(params);
  for (const [key, value] of Object.entries(changes)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  const search = next.toString();
  return search ? `/admin/orders?${search}` : '/admin/orders';
}

function DesktopOrders({ enabled }: { enabled: boolean }) {
  const query = new URLSearchParams(useSearchParams()?.toString());
  const storeId = Number(query.get('storeId')) || undefined;
  const archive = query.get('view') === 'archive';
  const deliveryMethod = DELIVERY_METHODS.find(({ value }) => value === query.get('delivery'))?.value ?? '';
  const paymentMethod = PAYMENT_METHODS.find(({ value }) => value === query.get('payment'))?.value ?? '';
  const archiveStatus = ARCHIVE_ORDER_STATUSES.find(({ value }) => value === query.get('archiveStatus'))?.value;
  const from = query.get('from') ?? '';
  const to = query.get('to') ?? '';
  const archivePage = Number(query.get('archivePage'));
  const page = Number.isSafeInteger(archivePage) && archivePage > 0 ? archivePage - 1 : 0;
  const orderParam = Number(query.get('order'));
  const openOrderId = Number.isSafeInteger(orderParam) && orderParam > 0 ? orderParam : null;

  const search = query.get('search') ?? '';
  const [draft, setDraft] = useState<{ source: string; value: string } | null>(null);
  const searchInput = draft?.source === search ? draft.value : search;
  const debouncedSearch = useDebouncedValue(searchInput);

  const updateQuery = useCallback((changes: Record<string, string>) => {
    const current = new URLSearchParams(window.location.search);
    window.history.replaceState(null, '', orderWorkspaceHref(current, changes));
  }, []);

  useEffect(() => {
    if (!enabled || debouncedSearch !== searchInput || debouncedSearch.trim() === search) return;
    updateQuery({ search: debouncedSearch.trim(), archivePage: '' });
  }, [debouncedSearch, enabled, search, searchInput, updateQuery]);

  function orderHref(id: number) {
    return orderWorkspaceHref(query, { order: String(id) });
  }

  function closeOrder() {
    updateQuery({ order: '' });
  }

  function resetFilters() {
    setDraft(null);
    const common = { storeId: '', search: '', delivery: '', payment: '', archivePage: '' };
    updateQuery(archive ? { ...common, archiveStatus: '', from: '', to: '' } : common);
  }

  return (
    <div className="orders-page__desktop">
      <div className="admin-page__header orders-page__toolbar">
        <h1>Заказы</h1>
        <div className="orders-page__views" role="group" aria-label="Представление заказов">
          <button type="button" aria-pressed={!archive} onClick={() => updateQuery({ view: '', order: '' })}>
            В работе
          </button>
          <button type="button" aria-pressed={archive} onClick={() => updateQuery({ view: 'archive', order: '' })}>
            Архив
          </button>
        </div>
      </div>

      <div className={`orders-page__workspace${archive ? '' : ' orders-page__workspace--board'}`}>
        <OrderWorkspaceFilters
          archive={archive}
          values={{
            storeId: storeId?.toString() ?? '', search: searchInput, delivery: deliveryMethod, payment: paymentMethod, archiveStatus: archiveStatus ?? '',
            from, to,
          }}
          onSearchChange={(value) => setDraft({ source: search, value })}
          onChange={(changes) => updateQuery({ ...changes, archivePage: '' })}
          onReset={resetFilters}
        />
        <div className="orders-page__workspace-content">
          <div className="orders-page__active-view" hidden={archive}>
            <OrdersBoard storeId={storeId} enabled={enabled && !archive} deliveryMethod={deliveryMethod}
              paymentMethod={paymentMethod} search={search} orderHref={orderHref} />
          </div>
          {archive && (
            <OrderArchive enabled={enabled}
              filters={{ storeId, status: archiveStatus, search, from, to, paymentMethod, deliveryMethod, page }}
              onPageChange={(nextPage) => updateQuery({ archivePage: nextPage > 0 ? String(nextPage + 1) : '' })}
              orderHref={orderHref} />
          )}
        </div>
      </div>
      {enabled && openOrderId && (
        <Modal open placement="right" title={`Заказ №${openOrderId}`} onClose={closeOrder}>
          <OrderDetails key={openOrderId} orderId={openOrderId} onClose={closeOrder} />
        </Modal>
      )}
    </div>
  );
}

export function OrdersPage() {
  const isDesktop = useSyncExternalStore(
    subscribeToViewport,
    () => window.matchMedia(DESKTOP_MEDIA).matches,
    () => null,
  );

  return (
    <div className="container-fluid admin-page orders-page">
      <div className="admin-page__header orders-page__mobile-heading">
        <h1>Заказы</h1>
      </div>

      <MobileOrders enabled={isDesktop === false} />

      <DesktopOrders enabled={isDesktop === true} />
    </div>
  );
}
