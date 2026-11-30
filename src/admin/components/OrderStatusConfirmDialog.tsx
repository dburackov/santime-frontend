'use client';

import { ConfirmDialog } from './ConfirmDialog';

interface OrderStatusConfirmDialogProps {
  orderId: number;
  status: 'CONFIRMED' | 'CANCELLED';
  pending: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function OrderStatusConfirmDialog({
  orderId, status, pending, error, onConfirm, onCancel,
}: OrderStatusConfirmDialogProps) {
  const confirming = status === 'CONFIRMED';
  return (
    <ConfirmDialog
      open
      title={`${confirming ? 'Подтвердить' : 'Отменить'} заказ №${orderId}?`}
      description={confirming
        ? 'Заказ перейдёт в «Подтверждён». Покупателю будет отправлено письмо о подтверждении.'
        : 'Заказ перейдёт в «Отменён».'}
      confirmLabel={confirming ? 'Подтвердить заказ' : 'Отменить заказ'}
      isPending={pending}
      error={error}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
