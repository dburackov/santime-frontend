import type { OrderResponse, OrderStatus } from '@/api/types';

/** Значения оплаты, доставки и статуса — сырые коды бэкенда; подписи для человека живут здесь. */
export const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Наличными или картой при получении' },
  { value: 'CARD', label: 'Онлайн-оплата (E-POS)' },
];

export const DELIVERY_METHODS = [
  { value: 'COURIER', label: 'Курьером' },
  { value: 'PICKUP', label: 'Самовывоз' },
  { value: 'CARRIER', label: 'Транспортной компанией' },
];

export const ORDER_STATUSES: { value: OrderStatus; label: string }[] = [
  { value: 'NEW', label: 'Новый' },
  { value: 'CONFIRMED', label: 'Подтверждён' },
  { value: 'READY', label: 'Готов к выдаче' },
  { value: 'DELIVERED', label: 'Доставлен' },
  { value: 'CANCELLED', label: 'Отменён' },
];

export const ARCHIVE_ORDER_STATUSES = ORDER_STATUSES.filter(
  ({ value }) => value === 'DELIVERED' || value === 'CANCELLED',
);

function labelOf(options: { value: string; label: string }[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

export function paymentMethodLabel(value: string): string {
  return labelOf(PAYMENT_METHODS, value);
}

export function deliveryMethodLabel(value: string): string {
  return labelOf(DELIVERY_METHODS, value);
}

export function orderConfirmationSendsEmail(order: Pick<OrderResponse, 'status' | 'email'>): boolean {
  return order.status === 'NEW' && Boolean(order.email?.trim());
}

export function orderStatusLabel(value: OrderStatus): string {
  return labelOf(ORDER_STATUSES, value);
}

export function formatOrderAddress({ city, address, postalCode }: Pick<OrderResponse, 'city' | 'address' | 'postalCode'>): string {
  return [city, address, postalCode].map((part) => part?.trim()).filter(Boolean).join(', ');
}

const minskDateTimeOptions = { timeZone: 'Europe/Minsk', dateStyle: 'short' } as const;
const minskDateTime = {
  short: new Intl.DateTimeFormat('ru-RU', { ...minskDateTimeOptions, timeStyle: 'short', hourCycle: 'h23' }),
  medium: new Intl.DateTimeFormat('ru-RU', { ...minskDateTimeOptions, timeStyle: 'medium' }),
};

function orderDate(value: string) {
  // API возвращает время в UTC без суффикса часового пояса.
  return new Date(/(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : value + 'Z');
}

export function formatOrderCreatedAt(value: string, timeStyle: keyof typeof minskDateTime = 'medium') {
  return minskDateTime[timeStyle].format(orderDate(value));
}

const relativeTime = new Intl.RelativeTimeFormat('ru-RU', { numeric: 'always' });

export function formatOrderAge(value: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - orderDate(value).getTime()) / 60000));
  if (minutes === 0) return 'только что';
  if (minutes < 60) return relativeTime.format(-minutes, 'minute');
  if (minutes < 1440) return relativeTime.format(-Math.floor(minutes / 60), 'hour');
  return relativeTime.format(-Math.floor(minutes / 1440), 'day');
}
