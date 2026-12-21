'use client';

import Link from 'next/link';
import { DiscountBadge } from './DiscountBadge';
import './ProductCard.css';
import { ProductPhotoSlider } from '@/components/ui/ProductPhotoSlider';
import { Price } from '@/components/ui/Price';
import { CartToggleButton } from '@/components/cart/CartToggleButton';
import type { VariantCardResponse } from '@/api/types';

interface ProductCardProps {
  variant: VariantCardResponse;
  featured?: boolean;
}

export function ProductCard({ variant, featured = false }: ProductCardProps) {
  return (
    <div className={featured ? 'product-card product-card--featured' : 'product-card'}>
      <DiscountBadge price={variant.price} oldPrice={variant.oldPrice} />
      {/* Своя ссылка у фото, а не растянутый ::after: зоны наведения слайдера обязаны лежать
          выше него, иначе указатель достаётся псевдоэлементу и mouseenter до зон не доходит.
          Клик по зоне всплывает до этой ссылки, так что фото по-прежнему ведёт в товар.
          tabIndex/aria-hidden — чтобы у карточки не появилось второй остановки табуляции. */}
      <Link
        href={`/product/${variant.variantSlug}`}
        className="product-card__photo"
        tabIndex={-1}
        aria-hidden="true"
      >
        <ProductPhotoSlider images={variant.images} alt={variant.name} size="card" />
      </Link>
      <div className="product-card__body">
        <div className="product-card__info">
          <Price value={variant.price} oldValue={variant.oldPrice} size="md" />
          {/* Ссылка обёрнута в заголовок, а не в карточку целиком: кнопка корзины
              не может лежать внутри ссылки. Кликабельность всей карточки даёт
              растянутый ::after у product-card__link. */}
          <h3 className="product-card__title">
            <Link href={`/product/${variant.variantSlug}`} className="product-card__link">
              {variant.name}
            </Link>
          </h3>
          {!variant.inStock && <span className="product-card__oos">Нет в наличии</span>}
        </div>
        <CartToggleButton variant={variant} className="product-card__cart" />
      </div>
    </div>
  );
}
