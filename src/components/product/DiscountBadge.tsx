import './DiscountBadge.css';
import type { VariantCardResponse } from '@/api/types';

export function DiscountBadge({ price, oldPrice }: Pick<VariantCardResponse, 'price' | 'oldPrice'>) {
  if (oldPrice == null || oldPrice <= price) return null;

  const discount = Math.round(((oldPrice - price) / oldPrice) * 100);
  return discount > 0 ? <span className="discount-badge">−{discount}%</span> : null;
}
