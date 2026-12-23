'use client';

import { StoreSelect, StoreName, useStores } from '@/admin/components/StoreSelect';
import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import '@/admin/admin.css';
import '@/admin/dragOrder.css';
import '@/components/filters/Filters.css';
import './CategoriesPage.css';
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  reorderCategories,
} from '@/api/admin';
import type { CategoryRequest, CategoryResponse } from '@/api/types';
import { useAdminResource } from '@/admin/useAdminResource';
import { useDragOrder } from '@/admin/useDragOrder';
import { Modal } from '@/admin/components/Modal';
import { ConfirmDialog } from '@/admin/components/ConfirmDialog';
import { CategoryImageModal } from '@/admin/components/CategoryImageModal';
import { SlugField } from '@/admin/components/SlugField';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Select } from '@/components/ui/Select';
import { fieldError, formError } from '@/admin/formErrors';
import { DragHandleIcon, PlusIcon, EditIcon, TrashIcon } from '@/components/ui/icons';

const QUERY_KEY = ['admin-categories'];

interface FormState {
  name: string;
  slug: string;
  storeId: string;
  parentCategoryId: string;
}

const EMPTY_FORM: FormState = { storeId: '1', name: '', slug: '', parentCategoryId: '' };

export function CategoriesPage() {
  const { items, isLoading, isError, refetch, createMutation, updateMutation, deleteMutation } =
    useAdminResource<CategoryResponse, CategoryRequest>({
      queryKey: QUERY_KEY,
      list: () => listCategories(),
      create: createCategory,
      update: updateCategory,
      remove: deleteCategory,
    });

  const queryClient = useQueryClient();
  const reorderMutation = useMutation({
    mutationFn: reorderCategories,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
  });

  const { items: list, itemProps, handleProps } = useDragOrder(
    items,
    (category) => category.id,
    (ids) => reorderMutation.mutate(ids),
  );

  const stores = useStores();
  const [storeFilter, setStoreFilter] = useState('');
  const [editing, setEditing] = useState<CategoryResponse | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<CategoryResponse | null>(null);
  const [imageTarget, setImageTarget] = useState<CategoryResponse | null>(null);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, storeId: storeFilter || EMPTY_FORM.storeId });
    setModalOpen(true);
  }

  function openEdit(category: CategoryResponse) {
    setEditing(category);
    setForm({
      storeId: String(category.storeId),
      name: category.name,
      slug: category.slug,
      parentCategoryId: category.parentCategoryId?.toString() ?? '',
    });
    setModalOpen(true);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const body: CategoryRequest = {
      storeId: Number(form.storeId),
      name: form.name,
      slug: form.slug,
      parentCategoryId: form.parentCategoryId ? Number(form.parentCategoryId) : null,
    };

    const action = editing
      ? updateMutation.mutateAsync({ id: editing.id, body })
      : createMutation.mutateAsync(body);

    action
      .then(() => setModalOpen(false))
      .catch(() => {
        /* ошибка отображается через activeMutation.error ниже */
      });
  }

  const activeMutation = editing ? updateMutation : createMutation;

  return (
    <div className="admin-page">
      <div className="admin-page__header">
        <h1>Категории</h1>
        <StoreSelect filter value={storeFilter} onChange={setStoreFilter} />
        <Button size="sm" onClick={openCreate}>
          <PlusIcon width={16} height={16} />
          Добавить категорию
        </Button>
      </div>

      {isError && <ErrorState description="Не удалось загрузить категории." onRetry={refetch} />}

      {!isError && (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <colgroup>
              <col className="categories-page__col--grip" />
              <col className="categories-page__col--id" />
              <col className="categories-page__col--photo" />
              <col className="categories-page__col--name" />
              <col className="categories-page__col--store" />
              <col className="categories-page__col--parent" />
              <col className="categories-page__col--actions" />
            </colgroup>
            <thead>
              <tr>
                <th />
                <th>ID</th>
                <th>Фото</th>
                <th>Название</th>
                <th>Магазин</th>
                <th>Родительская категория</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.filter((c) => !storeFilter || String(c.storeId) === storeFilter).map((category) => (
                <tr key={category.id} {...itemProps(category.id)}>
                  <td className="drag-handle" {...handleProps(category.id)}>
                    <DragHandleIcon width={16} height={16} />
                  </td>
                  <td className="mono-num">{category.id}</td>
                  <td>
                    {category.image ? (
                      <img
                        className="categories-page__thumb"
                        src={category.image.fallback}
                        alt=""
                        draggable={false}
                      />
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>{category.name}</td>
                  <td><StoreName id={category.storeId} /></td>
                  <td>{list.find((c) => c.id === category.parentCategoryId)?.name ?? '—'}</td>
                  <td>
                    <div className="admin-table__actions">
                      <Link href={`/admin/categories/${category.id}/attributes`} className="admin-table__link-btn">
                        Атрибуты
                      </Link>
                      {/* Фото заводится только у корневой категории; у остальных кнопка
                          остаётся, только пока фото есть — иначе его нечем было бы убрать
                          после назначения родителя. */}
                      {(category.parentCategoryId === null || category.image) && (
                        <button
                          type="button"
                          className="admin-table__link-btn"
                          onClick={() => setImageTarget(category)}
                        >
                          Фото
                        </button>
                      )}
                      <button
                        type="button"
                        className="admin-table__icon-btn"
                        onClick={() => openEdit(category)}
                        aria-label="Редактировать"
                      >
                        <EditIcon width={16} height={16} />
                      </button>
                      <button
                        type="button"
                        className="admin-table__icon-btn admin-table__icon-btn--danger"
                        onClick={() => setDeleteTarget(category)}
                        aria-label="Удалить"
                      >
                        <TrashIcon width={16} height={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!isLoading && items?.length === 0 && <div className="admin-empty">Категорий пока нет.</div>}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Редактировать категорию' : 'Новая категория'}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Отмена
            </Button>
            <Button size="sm" onClick={handleSubmit} disabled={activeMutation.isPending}>
              Сохранить
            </Button>
          </>
        }
      >
        <form className="admin-form" onSubmit={handleSubmit} id="category-form">
          <div className="admin-form-field">
            <label htmlFor="cat-parent">Родительская категория</label>
            <Select
              id="cat-parent"
              options={[
                { value: '', label: 'Нет (корневая категория)' },
                ...(items ?? [])
                  .filter((c) => !editing || (c.id !== editing.id && c.storeId === editing.storeId))
                  .map((c) => ({
                    value: String(c.id),
                    label: [c.name, stores.find((store) => store.id === c.storeId)?.name].filter(Boolean).join(' — '),
                  })),
              ]}
              value={form.parentCategoryId}
              onChange={(parentCategoryId) => {
                const parent = items?.find((category) => String(category.id) === parentCategoryId);
                setForm((f) => ({ ...f, parentCategoryId, storeId: parent ? String(parent.storeId) : f.storeId }));
              }}
              portal
              searchable
              searchPlaceholder="Поиск категории"
            />
          </div>
          <StoreSelect value={form.storeId} disabled={Boolean(editing || form.parentCategoryId)}
            onChange={(storeId) => setForm({ ...form, storeId })} />
          {formError(activeMutation.error) && (
            <div className="admin-banner-error">{formError(activeMutation.error)}</div>
          )}
          <div className="admin-form-field">
            <label htmlFor="cat-name">Название</label>
            <input
              id="cat-name"
              className="filter-text-input"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
            {fieldError(activeMutation.error, 'name') && (
              <span className="admin-form-error">{fieldError(activeMutation.error, 'name')}</span>
            )}
          </div>
          <SlugField
            id="cat-slug"
            value={form.slug}
            source={form.name}
            onChange={(slug) => setForm((f) => ({ ...f, slug }))}
            error={fieldError(activeMutation.error, 'slug')}
          />
        </form>
      </Modal>

      {imageTarget && (
        <CategoryImageModal
          category={list.find((c) => c.id === imageTarget.id) ?? imageTarget}
          queryKey={QUERY_KEY}
          onClose={() => setImageTarget(null)}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Удалить категорию?"
        description={`Категория «${deleteTarget?.name}» и все её товары будут удалены безвозвратно.`}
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
