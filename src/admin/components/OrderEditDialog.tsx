import { useState } from 'react';
import type { FormEvent } from 'react';
import { skipToken, useQuery } from '@tanstack/react-query';
import { previewOrderPromo } from '@/api/admin';
import type { AdminOrderComposition, OrderResponse, OrderStatus } from '@/api/types';
import { useSaveAdminOrder } from '@/queries/adminOrders';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { DELIVERY_METHODS, ORDER_STATUSES, PAYMENT_METHODS } from '@/utils/orderLabels';
import { fieldError, formError } from '@/admin/formErrors';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';
import { getDraftOrderTotals, MAX_ORDER_ITEM_QUANTITY, OrderItemsEditor } from './OrderItemsEditor';
import type { DraftOrderItem } from './OrderItemsEditor';
import { RequiredMark } from './RequiredMark';

interface FormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  postalCode: string;
  paymentMethod: string;
  deliveryMethod: string;
  comment: string;
  status: OrderStatus;
  items: DraftOrderItem[];
  promoCode: string | null;
}

function toForm(order: OrderResponse): FormState {
  return {
    firstName: order.firstName,
    lastName: order.lastName ?? '',
    email: order.email ?? '',
    phone: order.phone ?? '',
    city: order.city ?? '',
    address: order.address ?? '',
    postalCode: order.postalCode ?? '',
    paymentMethod: order.paymentMethod,
    deliveryMethod: order.deliveryMethod,
    comment: order.comment ?? '',
    status: order.status,
    items: order.items.map((item) => ({ ...item, quantity: String(item.quantity) })),
    promoCode: order.promoCode,
  };
}

function draftComposition(form: FormState, order: OrderResponse): AdminOrderComposition | undefined {
  const changed = form.items.length !== order.items.length || form.items.some(
    (item, index) => item.id !== order.items[index]?.id || Number(item.quantity) !== order.items[index]?.quantity,
  );
  if (!changed) return undefined;
  return {
    revision: order.itemsRevision,
    items: form.items.map((item) => item.id === undefined
      ? { productVariantId: item.productVariantId, quantity: Number(item.quantity) }
      : { id: item.id, quantity: Number(item.quantity) }),
  };
}

function customerDetails(form: FormState) {
  return {
    firstName: form.firstName,
    lastName: form.lastName || null,
    email: form.email || null,
    phone: form.phone || null,
    city: form.city || null,
    address: form.address || null,
    postalCode: form.postalCode || null,
    paymentMethod: form.paymentMethod,
    deliveryMethod: form.deliveryMethod,
    comment: form.comment || null,
    status: form.status,
  };
}

interface OrderEditDialogProps {
  order: OrderResponse;
  embedded: boolean;
  hidden: boolean;
  onClose: () => void;
  onDelete: () => void;
}

export function OrderEditDialog({ order, embedded, hidden, onClose, onDelete }: OrderEditDialogProps) {
  const [form, setForm] = useState(() => toForm(order));
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const save = useSaveAdminOrder(order.id, onClose);

  const composition = draftComposition(form, order);
  const promoChanged = form.promoCode !== order.promoCode;
  const validItems = form.items.length > 0 && form.items.every(({ quantity }) => {
    const value = Number(quantity);
    return Number.isInteger(value) && value >= 1 && value <= MAX_ORDER_ITEM_QUANTITY;
  });
  const previewCode = validItems && (promoChanged || composition) ? form.promoCode : null;
  const promoPreview = useQuery({
    queryKey: ['admin-order-promo-preview', order.id, order.itemsRevision, previewCode, composition],
    queryFn: previewCode ? () => previewOrderPromo(order.id, previewCode, composition) : skipToken,
    enabled: !hidden,
    retry: false,
    gcTime: 0,
  });
  const quote = promoPreview.isSuccess ? promoPreview.data : undefined;
  const quoteRequired = Boolean(previewCode && (!quote || promoPreview.isFetching));
  const totals = quote
    ? { subtotal: quote.subtotal, discount: quote.discountAmount, total: quote.totalPrice }
    : getDraftOrderTotals(form.items, promoChanged ? 0 : order.discountAmount);
  const details = customerDetails(form);
  const canSave = validItems && !quoteRequired && !save.isPending;

  function change<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function textField(field: 'firstName' | 'lastName' | 'email' | 'phone' | 'city' | 'postalCode' | 'address',
    label: string, { type = 'text', required = false, numeric = false } = {}) {
    const id = `order-${field.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())}`;
    const error = fieldError(save.error, field);
    return (
      <div className="admin-form-field">
        <label htmlFor={id}>{label}{required && <RequiredMark />}</label>
        <input id={id} type={type} className={numeric ? 'filter-text-input mono-num' : 'filter-text-input'}
          value={form[field]} required={required} onChange={(event) => change(field, event.target.value)} />
        {error && <span className="admin-form-error">{error}</span>}
      </div>
    );
  }

  function applyPromo() {
    const code = promoInput.trim().toUpperCase();
    if (!code || !validItems || save.isPending) return;
    setPromoInput('');
    change('promoCode', code);
    if (code === previewCode) void promoPreview.refetch();
  }

  function removePromo() {
    setPromoInput('');
    change('promoCode', null);
  }

  function closeEdit() {
    if (save.isPending || closeConfirmOpen) return;
    if (composition || promoChanged || JSON.stringify(details) !== JSON.stringify(customerDetails(toForm(order)))) {
      setCloseConfirmOpen(true);
      return;
    }
    onClose();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    save.mutate({
      ...details,
      composition: composition && { ...composition, expectedTotal: totals.total },
      promoChange: promoChanged ? {
        itemsRevision: order.itemsRevision,
        expectedCode: order.promoCode,
        code: quote?.code ?? form.promoCode,
        expectedTotal: totals.total,
      } : undefined,
    });
  }

  return (
    <>
      <Modal
        open={!hidden}
        onClose={closeEdit}
        placement={embedded ? 'adjacent' : 'center'}
        title="Редактировать заказ"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={closeEdit} disabled={save.isPending}>
              Отмена
            </Button>
            <Button size="sm" type="submit" form="order-edit-form" disabled={!canSave}>
              Сохранить
            </Button>
          </>
        }
      >
        <form id="order-edit-form" className="admin-form" onSubmit={handleSubmit}>
          {formError(save.error) && (
            <div className="admin-banner-error">{formError(save.error)}</div>
          )}

          <OrderItemsEditor
            storeId={order.storeId}
            items={form.items}
            totals={quoteRequired ? undefined : totals}
            onChange={(items) => change('items', items)}
          >
            <div className="admin-form-field">
              <label htmlFor="order-promo-code">Промокод</label>
              {form.promoCode && (
                <div className="order-items-editor__promo-code">
                  <span className="order-detail__promo-code">{quote?.code ?? form.promoCode}</span>
                  <Button type="button" size="sm" variant="secondary" className="order-items-editor__remove"
                    aria-label="Удалить промокод" disabled={save.isPending} onClick={removePromo}>
                    Удалить
                  </Button>
                </div>
              )}
              <div className="order-items-editor__promo-input">
                <input id="order-promo-code" className="filter-text-input" autoComplete="off" maxLength={64}
                  value={promoInput} disabled={save.isPending}
                  onChange={(event) => setPromoInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      applyPromo();
                    }
                  }} />
                <Button type="button" size="sm" variant="secondary"
                  disabled={!promoInput.trim() || !validItems || save.isPending} onClick={applyPromo}>
                  Применить
                </Button>
              </div>
              {previewCode && promoPreview.isFetching && <span role="status">Расчёт скидки…</span>}
              {previewCode && promoPreview.isError && !promoPreview.isFetching && (
                <span className="admin-form-error" role="alert">{formError(promoPreview.error)}</span>
              )}
            </div>
          </OrderItemsEditor>

          <div className="admin-form-field order-detail__status-field" data-status={form.status}>
            <label htmlFor="order-status">Статус<RequiredMark /></label>
            <Select
              id="order-status"
              options={ORDER_STATUSES}
              value={form.status}
              onChange={(value) => change('status', value as OrderStatus)}
              portal
            />
          </div>

          <div className="admin-form-row">
            {textField('firstName', 'Имя', { required: true })}
            {textField('lastName', 'Фамилия')}
          </div>

          <div className="admin-form-row">
            {textField('email', 'Email', { type: 'email' })}
            {textField('phone', 'Телефон', { type: 'tel' })}
          </div>

          <div className="admin-form-row">
            {textField('city', 'Город')}
            {textField('postalCode', 'Индекс', { numeric: true })}
          </div>

          {textField('address', 'Адрес')}

          <div className="admin-form-row">
            <div className="admin-form-field">
              <label htmlFor="order-payment">Оплата<RequiredMark /></label>
              <Select
                id="order-payment"
                options={PAYMENT_METHODS}
                value={form.paymentMethod}
                onChange={(value) => change('paymentMethod', value)}
                portal
              />
            </div>
            <div className="admin-form-field">
              <label htmlFor="order-delivery">Доставка<RequiredMark /></label>
              <Select
                id="order-delivery"
                options={DELIVERY_METHODS}
                value={form.deliveryMethod}
                onChange={(value) => change('deliveryMethod', value)}
                portal
              />
            </div>
          </div>

          <div className="admin-form-field">
            <label htmlFor="order-comment">Комментарий</label>
            <textarea
              id="order-comment"
              value={form.comment}
              onChange={(e) => change('comment', e.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="order-detail__delete"
            disabled={save.isPending}
            onClick={onDelete}
          >
            Удалить заказ
          </Button>
        </form>
      </Modal>
      <ConfirmDialog
        open={closeConfirmOpen}
        portal={embedded}
        title="Закрыть без сохранения?"
        description="Изменения заказа будут потеряны."
        confirmLabel="Закрыть"
        onCancel={() => setCloseConfirmOpen(false)}
        onConfirm={() => {
          onClose();
        }}
      />
    </>
  );
}
