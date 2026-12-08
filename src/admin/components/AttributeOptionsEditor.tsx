'use client';

import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import '@/admin/admin.css';
import '@/admin/dragOrder.css';
import '@/components/filters/Filters.css';
import './AttributeOptionsEditor.css';
import {
  listAttributeOptions,
  reorderAttributeOptions,
  createAttributeOption,
  updateAttributeOption,
  deleteAttributeOption,
} from '@/api/admin';
import type { AttributeOptionRequest, AttributeOptionResponse } from '@/api/types';
import { useDragOrder } from '@/admin/useDragOrder';
import { useAdminResource } from '@/admin/useAdminResource';
import { Modal } from '@/admin/components/Modal';
import { ConfirmDialog } from '@/admin/components/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { AdminLoading } from '@/admin/components/AdminLoading';
import { fieldError, formError } from '@/admin/formErrors';
import { DragHandleIcon, PlusIcon, EditIcon, TrashIcon } from '@/components/ui/icons';

interface AttributeOptionsEditorProps {
  attributeId: number;
  heading?: string;
  onValueChange?: (previous: string | null, next: string | null) => void;
}

export function AttributeOptionsEditor({ attributeId, heading, onValueChange }: AttributeOptionsEditorProps) {
  const formId = useId();
  const inputId = useId();
  const { items, isLoading, isError, refetch, createMutation, updateMutation, deleteMutation } = useAdminResource<
    AttributeOptionResponse,
    AttributeOptionRequest
  >({
    queryKey: ['admin-attribute-options', attributeId],
    list: () => listAttributeOptions(attributeId),
    create: (body) => createAttributeOption(attributeId, body),
    update: (id, body) => updateAttributeOption(attributeId, id, body),
    remove: (id) => deleteAttributeOption(attributeId, id),
  });

  const reorderMutation = useMutation({
    mutationFn: (ids: number[]) => reorderAttributeOptions(attributeId, ids),
    onSettled: async () => {
      await refetch();
      resetOrder();
    },
  });
  const { items: orderedOptions, itemProps, handleProps, resetOrder } = useDragOrder(
    items,
    (option) => option.id,
    (ids) => reorderMutation.mutate(ids),
  );

  const [editing, setEditing] = useState<AttributeOptionResponse | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [value, setValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AttributeOptionResponse | null>(null);

  function openCreate() {
    createMutation.reset();
    setEditing(null);
    setValue('');
    setModalOpen(true);
  }

  function openEdit(option: AttributeOptionResponse) {
    updateMutation.reset();
    setEditing(option);
    setValue(option.value);
    setModalOpen(true);
  }

  function openDelete(option: AttributeOptionResponse) {
    deleteMutation.reset();
    setDeleteTarget(option);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const body: AttributeOptionRequest = { value };
    const action = editing
      ? updateMutation.mutateAsync({ id: editing.id, body })
      : createMutation.mutateAsync(body);
    action.then((saved) => {
      onValueChange?.(editing?.value ?? null, saved.value);
      setModalOpen(false);
    }).catch(() => {});
  }

  const activeMutation = editing ? updateMutation : createMutation;

  return (
    <>
      <div className={heading ? 'admin-page__header' : 'attribute-options-editor__actions'}>
        {heading && <h1>{heading}</h1>}
        <Button size="sm" onClick={openCreate}>
          <PlusIcon width={16} height={16} />
          Добавить значение
        </Button>
      </div>

      {isLoading && <AdminLoading label="Загрузка значений…" />}
      {isError && <ErrorState description="Не удалось загрузить значения." onRetry={refetch} />}

      {reorderMutation.isError && (
        <div className="admin-banner-error" role="alert">{formError(reorderMutation.error)}</div>
      )}

      {!isLoading && !isError && (
        <div className="admin-table-wrap attribute-options-editor__table-wrap">
          <table className="admin-table attribute-options-editor__table">
            <colgroup>
              <col className="attribute-options-editor__col--grip" />
              <col className="attribute-options-editor__col--id" />
              <col />
              <col className="attribute-options-editor__col--actions" />
            </colgroup>
            <thead>
              <tr>
                <th aria-label="Порядок" />
                <th>ID</th>
                <th>Значение</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {orderedOptions.map((option) => (
                <tr key={option.id} {...itemProps(option.id)}>
                  <td className="drag-handle" {...(reorderMutation.isPending ? {} : handleProps(option.id))}>
                    <DragHandleIcon width={16} height={16} />
                  </td>
                  <td className="mono-num">{option.id}</td>
                  <td>{option.value}</td>
                  <td>
                    <div className="admin-table__actions">
                      <button
                        type="button"
                        className="admin-table__icon-btn"
                        onClick={() => openEdit(option)}
                        aria-label="Редактировать"
                      >
                        <EditIcon width={16} height={16} />
                      </button>
                      <button
                        type="button"
                        className="admin-table__icon-btn admin-table__icon-btn--danger"
                        onClick={() => openDelete(option)}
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
          {items?.length === 0 && <div className="admin-empty">Значений пока нет.</div>}
        </div>
      )}

      <Modal
        portal
        open={modalOpen}
        onClose={() => { if (!activeMutation.isPending) setModalOpen(false); }}
        title={editing ? 'Редактировать значение' : 'Новое значение'}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)} disabled={activeMutation.isPending}>
              Отмена
            </Button>
            <Button size="sm" type="submit" form={formId} disabled={activeMutation.isPending}>
              Сохранить
            </Button>
          </>
        }
      >
        <form id={formId} className="admin-form" onSubmit={handleSubmit}>
          {formError(activeMutation.error) && (
            <div className="admin-banner-error">{formError(activeMutation.error)}</div>
          )}
          <div className="admin-form-field">
            <label htmlFor={inputId}>Значение</label>
            <input
              id={inputId}
              className="filter-text-input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              required
            />
            {fieldError(activeMutation.error, 'value') && (
              <span className="admin-form-error">{fieldError(activeMutation.error, 'value')}</span>
            )}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        portal
        open={deleteTarget !== null}
        title="Удалить значение?"
        description={`Значение «${deleteTarget?.value}» будет удалено.`}
        onCancel={() => { if (!deleteMutation.isPending) setDeleteTarget(null); }}
        isPending={deleteMutation.isPending}
        error={formError(deleteMutation.error)}
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteMutation.mutate(deleteTarget.id, {
            onSuccess: () => {
              onValueChange?.(deleteTarget.value, null);
              setDeleteTarget(null);
            },
          });
        }}
      />
    </>
  );
}
