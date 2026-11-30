import './Price.css';
import { CurrencySymbol } from './CurrencySymbol';
import { formatPrice } from '@/utils/price';

interface PriceProps {
  value: number;
  oldValue?: number | null;
  size?: 'sm' | 'md' | 'lg';
  stacked?: boolean;
  highlightDiscount?: boolean;
  className?: string;
}

export function Price({ value, oldValue, size = 'md', stacked = false, highlightDiscount = true, className }: PriceProps) {
  const discounted = oldValue != null && oldValue > value;

  const priceSpan = (
    <span className={`price price--${size} ${discounted && highlightDiscount ? 'price--discounted' : ''} ${className ?? ''}`}>
      {formatPrice(value)} <CurrencySymbol />
    </span>
  );

  if (!discounted) return priceSpan;

  return (
    <span className={`price-group price-group--${size} ${stacked ? 'price-group--stacked' : ''}`}>
      {priceSpan}
      <span className="price__old">
        <span className="price__old-value">{formatPrice(oldValue)}</span> <CurrencySymbol />
      </span>
    </span>
  );
}
