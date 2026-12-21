const formatter = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Цена для показа человеку: «1 249,00» — запятая и узкий пробел в разрядах. */
export function formatPrice(value: number, mode: 'full' | 'tariff' = 'full'): string {
  const price = formatter.format(value);
  return mode === 'tariff' ? price.replace(/,00$/, '') : price;
}

/**
 * Цена для машин: «1249.00» — точка, без разделителей разрядов.
 *
 * Нужна отдельно от formatPrice для schema.org Offer.price: человеческий
 * формат ru-RU разделяет разряды узким неразрывным пробелом и ставит запятую,
 * а робот ждёт обычное десятичное число и разберёт такое неверно.
 */
export function formatPriceMachine(value: number): string {
  return value.toFixed(2);
}
