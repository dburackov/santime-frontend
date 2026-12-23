'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { listProductGroups } from '@/api/admin';
import type { OrderItemResponse } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { Pagination } from '@/components/ui/Pagination';
import { Price } from '@/components/ui/Price';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import './OrderItemsEditor.css';

export const MAX_ORDER_ITEM_QUANTITY = 2147483647;

type DraftItemFields = Pick<OrderItemResponse, 'productName' | 'sku' | 'price'> & {
  quantity: string;
  salePrice?: number;
};

export type DraftOrderItem = DraftItemFields & (
  { id: number; productVariantId: number | null } |
  { id?: undefined; productVariantId: number }
);

export function getDraftOrderTotals(items: DraftOrderItem[], savedDiscount: number) {
  const subtotal = items.reduce((sum, item) => {
    const quantity = Number(item.quantity);
    return Number.isSafeInteger(quantity) && quantity > 0 ? sum + Math.round(item.price * 100) * quantity : sum;
  }, 0);
  const discount = Math.min(subtotal, Math.round(savedDiscount * 100));
  return { subtotal: subtotal / 100, discount: discount / 100, total: (subtotal - discount) / 100 };
}

interface OrderItemsEditorProps {
  storeId: number;
  items: DraftOrderItem[];
  totals?: ReturnType<typeof getDraftOrderTotals>;
  children: ReactNode;
  onChange: (items: DraftOrderItem[]) => void;
}

export function OrderItemsEditor({ storeId, items, totals, children, onChange }: OrderItemsEditorProps) {
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(0);
  const search = useDebouncedValue(searchInput.trim(), 300);
  const searching = search !== '' && search === searchInput.trim();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['admin-order-item-catalog', storeId, search, page],
    queryFn: () => listProductGroups({ storeId, search, page, size: 8, sort: 'id,desc' }),
    enabled: searching,
  });
  const variants = data?.content.flatMap((group) => group.variants) ?? [];
  const selectedVariants = new Set(items.map((item) => item.productVariantId));

  return (
    <section className="order-items-editor" aria-labelledby="order-items-editor-title">
      <h3 id="order-items-editor-title">Состав заказа</h3>
      {items.length === 0 && <p className="admin-form-error" role="status">Добавьте хотя бы одну позицию.</p>}
      {items.length > 0 && (
        <ul className="order-items-editor__list">
          {items.map((item, index) => (
            <li key={item.id ? `item-${item.id}` : `variant-${item.productVariantId}`} className="order-items-editor__row">
              <div className="order-items-editor__product">
                <span>{item.productName}</span>
                <span className="order-items-editor__sku mono-num">{item.sku}</span>
                <Price value={item.salePrice ?? item.price} oldValue={item.price} highlightDiscount={false} size="sm" />
              </div>
              <input className="filter-text-input order-items-editor__quantity" type="number" min={1} max={MAX_ORDER_ITEM_QUANTITY}
                step={1} required aria-label={`Количество: ${item.sku}`} value={item.quantity}
                onChange={(event) => onChange(items.map((line, lineIndex) => lineIndex === index
                  ? { ...line, quantity: event.target.value } : line))} />
              <Button type="button" size="sm" variant="secondary" className="order-items-editor__remove"
                aria-label={`Удалить позицию: ${item.sku}`}
                onClick={() => onChange(items.filter((_, lineIndex) => lineIndex !== index))}>
                Удалить
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="admin-form-field">
        <label htmlFor="order-item-search">Добавить товар</label>
        <input id="order-item-search" className="filter-text-input" type="search" placeholder="Название или артикул" value={searchInput}
          onChange={(event) => {
            setSearchInput(event.target.value);
            setPage(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.preventDefault();
          }} />
      </div>
      {searching && (
        isError ? (
          <div className="order-items-editor__result-message">
            <p className="admin-form-error" role="alert">Не удалось найти товары.</p>
            <Button type="button" variant="secondary" size="sm" onClick={() => refetch()}>Повторить</Button>
          </div>
        ) : isPending ? <p className="order-items-editor__result-message" role="status">Поиск товаров…</p> : (
          <>
            {variants.length === 0 && <p className="order-items-editor__result-message">Товары не найдены.</p>}
            <ul className="order-items-editor__list">
              {variants.map((variant) => {
                const alreadyAdded = selectedVariants.has(variant.id);
                return (
                  <li key={variant.id} className="order-items-editor__row">
                    <div className="order-items-editor__product">
                      <span>{variant.name}</span>
                      <span className="order-items-editor__sku mono-num">{variant.sku}</span>
                      <Price value={variant.price} size="sm" />
                    </div>
                    <Button type="button" size="sm" variant="secondary"
                      disabled={alreadyAdded || !variant.active || variant.stockQuantity === 0}
                      onClick={() => onChange([...items, {
                        productVariantId: variant.id,
                        productName: variant.name,
                        sku: variant.sku,
                        price: variant.price,
                        quantity: '1',
                      }])}>
                      {alreadyAdded ? 'В заказе' : !variant.active ? 'Скрыт' : variant.stockQuantity === 0 ? 'Нет в наличии' : 'Добавить'}
                    </Button>
                  </li>
                );
              })}
            </ul>
            {data && <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />}
          </>
        )
      )}
      {children}
      {totals && (
        <dl className="order-items-editor__totals">
          <div><dt>Товары</dt><dd><Price value={totals.subtotal} size="sm" /></dd></div>
          {totals.discount > 0 && <div><dt>Скидка</dt><dd>−<Price value={totals.discount} size="sm" /></dd></div>}
          <div><dt>Итого</dt><dd><Price value={totals.total} size="sm" /></dd></div>
        </dl>
      )}
    </section>
  );
}
