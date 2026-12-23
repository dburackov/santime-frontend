'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import '@/admin/admin.css';
import '@/admin/dragOrder.css';
import '@/components/filters/Filters.css';
import './BestsellersPage.css';
import {
  createBestseller,
  deleteBestseller,
  listBestsellers,
  listProductGroups,
  reorderBestsellers,
} from '@/api/admin';
import type { BestsellerResponse } from '@/api/types';
import { StoreSelect, StoreName } from '@/admin/components/StoreSelect';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { isUsableSearchTerm, normalizeSearchTerm } from '@/hooks/catalogQuery';
import { Modal } from '@/admin/components/Modal';
import { ConfirmDialog } from '@/admin/components/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { formError } from '@/admin/formErrors';
import { formatPrice } from '@/utils/price';
import { useDragOrder } from '@/admin/useDragOrder';
import { DragHandleIcon, PlusIcon, TrashIcon } from '@/components/ui/icons';

const QUERY_KEY = ['admin-bestsellers'];

export function BestsellersPage() {
  const queryClient = useQueryClient();
  const { data: items, isError, refetch } = useQuery({ queryKey: QUERY_KEY, queryFn: listBestsellers });

  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<BestsellerResponse | null>(null);

  const [storeFilter, setStoreFilter] = useState('');
  const term = normalizeSearchTerm(search);
  const debounced = useDebouncedValue(term, 350);
  const isQueryTooShort = term.length > 0 && !isUsableSearchTerm(term);
  const searching = modalOpen && isUsableSearchTerm(term);
  const { data, isFetching, isError: searchFailed } = useQuery({
    queryKey: ['bestseller-search', storeFilter, debounced],
    queryFn: () => listProductGroups({
      storeId: Number(storeFilter) || undefined, search: debounced, size: 20, includeImages: false,
    }),
    enabled: searching && debounced === term,
  });
  const isSearching = searching && (isFetching || debounced !== term);
  const results = searching && !isSearching
    ? data?.content.flatMap((group) => group.variants.filter((variant) => variant.active)) ?? []
    : [];

  function invalidate() {
    return queryClient.invalidateQueries({ queryKey: QUERY_KEY });
  }

  const addMutation = useMutation({ mutationFn: createBestseller, onSuccess: invalidate });
  const deleteMutation = useMutation({ mutationFn: deleteBestseller, onSuccess: invalidate });
  const reorderMutation = useMutation({ mutationFn: reorderBestsellers, onSuccess: invalidate });

  const { items: list, itemProps, handleProps } = useDragOrder(
    items,
    (item) => item.id,
    (ids) => reorderMutation.mutate(ids),
  );
  const visible = list.filter((item) => !storeFilter || String(item.storeId) === storeFilter);
  const alreadyAdded = new Set(list.map((item) => item.productVariantId));

  function add(variantId: number) {
    addMutation.mutate(
      { productVariantId: variantId, sortOrder: list.length },
      { onSuccess: () => setSearch('') },
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-page__header">
        <h1>Хиты продаж</h1>
        <StoreSelect filter value={storeFilter} onChange={setStoreFilter} />
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <PlusIcon width={16} height={16} />
          Добавить товар
        </Button>
      </div>

      <p className="admin-hint">
        На главную каждого магазина попадают первые 8 позиций его подборки. Товары снятых с публикации карточек в подборке не
        показываются, но и не удаляются отсюда.
      </p>

      {isError && <ErrorState description="Не удалось загрузить подборку." onRetry={refetch} />}

      {!isError && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <colgroup>
              <col className="bestsellers-page__col--grip" />
              <col className="bestsellers-page__col--position" />
              <col className="bestsellers-page__col--product" />
              <col className="bestsellers-page__col--sku" />
              <col className="bestsellers-page__col--price" />
              <col className="bestsellers-page__col--actions" />
            </colgroup>
            <thead>
              <tr>
                <th />
                <th>№</th>
                <th>Товар</th>
                <th>Артикул</th>
                <th>Цена</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((item, index) => (
                <tr key={item.id} {...itemProps(item.id)}>
                  <td className="drag-handle" {...handleProps(item.id)}>
                    <DragHandleIcon width={16} height={16} />
                  </td>
                  <td className="mono-num">{index + 1}</td>
                  <td>{item.productName} — <StoreName id={item.storeId} /></td>
                  <td className="mono-num">{item.variantSku}</td>
                  <td className="mono-num">{formatPrice(item.price)}</td>
                  <td>
                    <div className="admin-table__actions">
                      <button
                        type="button"
                        className="admin-table__icon-btn admin-table__icon-btn--danger"
                        onClick={() => setDeleteTarget(item)}
                        aria-label="Убрать из подборки"
                      >
                        <TrashIcon width={16} height={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {visible.length === 0 && <div className="admin-empty">Подборка пуста — на главной блок не показывается.</div>}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Добавить в хиты продаж"
        footer={
          <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
            Готово
          </Button>
        }
      >
        <div className="admin-form">
          <StoreSelect filter id="bestseller-store-filter" value={storeFilter} onChange={setStoreFilter} />
          {formError(addMutation.error) && <div className="admin-banner-error">{formError(addMutation.error)}</div>}

          <div className="admin-form-field">
            <label htmlFor="bestseller-search">Поиск товара</label>
            <input
              id="bestseller-search"
              className="filter-text-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Название товара"
              autoComplete="off"
            />
          </div>

          {isQueryTooShort && <div className="admin-empty">Введите хотя бы 2 символа.</div>}
          {isSearching && <div className="admin-empty">Ищем…</div>}
          {searchFailed && searching && <ErrorState description="Не удалось загрузить товары." />}
          {!searchFailed && !isSearching && !isQueryTooShort && search.trim() && results.length === 0 && (
            <div className="admin-empty">Ничего не найдено.</div>
          )}

          {results.length > 0 && (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <colgroup>
                  <col className="bestsellers-page__col--found-product" />
                  <col className="bestsellers-page__col--found-price" />
                  <col className="bestsellers-page__col--found-action" />
                </colgroup>
                <tbody>
                  {results.map((variant) => (
                    <tr key={variant.id}>
                      <td>{variant.name}</td>
                      <td className="mono-num">{formatPrice(variant.price)}</td>
                      <td>
                        <Button
                          size="sm"
                          onClick={() => add(variant.id)}
                          disabled={alreadyAdded.has(variant.id) || addMutation.isPending}
                        >
                          {alreadyAdded.has(variant.id) ? 'Уже в подборке' : 'Добавить'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Убрать из хитов продаж?"
        description={`Товар «${deleteTarget?.productName}» пропадёт из подборки на главной. Сам товар останется в каталоге.`}
        onCancel={() => setDeleteTarget(null)}
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteMutation.mutate(deleteTarget.id, { onSuccess: () => setDeleteTarget(null) });
        }}
      />
    </div>
  );
}
