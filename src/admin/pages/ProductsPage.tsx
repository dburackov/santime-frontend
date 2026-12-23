'use client';

import { StoreSelect, useStores } from '@/admin/components/StoreSelect';
import { Fragment, useEffect, useId, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import '@/admin/admin.css';
import '@/components/filters/Filters.css';
import './ProductsPage.css';
import {
  listProductGroups,
  createVariant,
  createVariantSibling,
  updateVariant,
  deleteVariant,
  updateProductGroup,
  replaceProductGroupAxes,
  listCategories,
  listCategoryProductCounts,
  listBrands,
  listCategoryAttributes,
  listAttributeOptions,
  uploadVariantImage,
  uploadGroupImage,
} from '@/api/admin';
import type {
  AttributeOptionResponse,
  AttributeValue,
  ExternalProductResponse,
  CategoryAttributeResponse,
  ProductGroupAxisRequest,
  ProductGroupRequest,
  ProductGroupRowResponse,
  ProductVariantResponse,
  ProductVariantSiblingRequest,
  ProductVariantUpdateRequest,
} from '@/api/types';
import { AttributeOptionsEditor } from '@/admin/components/AttributeOptionsEditor';
import { ProductTransferModal } from '@/admin/components/ProductTransferModal';
import { useProductPhotoDrafts } from '@/admin/components/useProductPhotoDrafts';
import { ProductImagesEditor } from '@/admin/components/ProductImagesEditor';
import { AdminLoading } from '@/admin/components/AdminLoading';
import { Modal } from '@/admin/components/Modal';
import { ConfirmDialog } from '@/admin/components/ConfirmDialog';
import { SlugField } from '@/admin/components/SlugField';
import { ExternalSourceField } from '@/admin/components/ExternalSourceField';
import { RequiredMark } from '@/admin/components/RequiredMark';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { CurrencySymbol } from '@/components/ui/CurrencySymbol';
import { fieldError, formError } from '@/admin/formErrors';
import { groupTitle } from '@/admin/productGroupTitle';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ArrowRightIcon, PlusIcon, SettingsIcon, TrashIcon } from '@/components/ui/icons';
import { formatPrice } from '@/utils/price';
import { formatOrderCreatedAt } from '@/utils/orderLabels';
import { blurOnWheel } from '@/utils/numberInput';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

/** Остаток при заполнении из источника: их наличие к нашему складу отношения не имеет. */
const IMPORTED_STOCK_QUANTITY = '5';

interface FormState {
  name: string;
  slug: string;
  sku: string;
  price: string;
  oldPrice: string;
  stockQuantity: string;
  weightKg: string;
  active: boolean;
  /** Поле модели, а не позиции, но им определяется набор характеристик формы — нужно во всех режимах. */
  categoryId: string;
  attributes: Record<string, string>;
}

const EMPTY_FORM: FormState = {
  name: '', slug: '', sku: '', price: '', oldPrice: '', stockQuantity: '0', weightKg: '',
  active: true, categoryId: '', attributes: {},
};

const EMPTY_GROUP_FORM = { name: '', brandId: '', description: '', warrantyYears: '' };

function groupToForm(group: ProductGroupRowResponse) {
  return {
    name: group.name ?? '',
    brandId: group.brandId?.toString() ?? '',
    description: group.description ?? '',
    warrantyYears: group.warrantyYears?.toString() ?? '',
  };
}

function sameGroupForm(a: typeof EMPTY_GROUP_FORM, b: typeof EMPTY_GROUP_FORM) {
  return a.name === b.name && a.brandId === b.brandId &&
    a.description === b.description && a.warrantyYears === b.warrantyYears;
}

/** Незаполненное поле и отсутствующий ключ — одно и то же, иначе форма «грязная» сразу после открытия. */
function sameAttributes(a: Record<string, string>, b: Record<string, string>): boolean {
  const slugs = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const slug of slugs) {
    if ((a[slug] ?? '') !== (b[slug] ?? '')) return false;
  }
  return true;
}

function sameForm(a: FormState, b: FormState): boolean {
  return (
    a.name === b.name &&
    a.slug === b.slug &&
    a.sku === b.sku &&
    a.price === b.price &&
    a.oldPrice === b.oldPrice &&
    a.stockQuantity === b.stockQuantity &&
    a.weightKg === b.weightKg &&
    a.active === b.active &&
    a.categoryId === b.categoryId &&
    sameAttributes(a.attributes, b.attributes)
  );
}

/**
 * Режим формы позиции: новая позиция, правка, либо новое исполнение существующей.
 * В двух последних несёт строку модели — из неё берутся оси.
 */
type FormMode =
  | { kind: 'create' }
  | { kind: 'edit'; group: ProductGroupRowResponse; variant: ProductVariantResponse }
  | { kind: 'sibling'; group: ProductGroupRowResponse; source: ProductVariantResponse };

export function ProductsPage() {
  const queryClient = useQueryClient();
  const { data: categories } = useQuery({ queryKey: ['admin-categories'], queryFn: () => listCategories() });
  const { data: counts } = useQuery({
    queryKey: ['admin-category-product-counts'],
    queryFn: listCategoryProductCounts,
  });
  const { data: brands } = useQuery({ queryKey: ['admin-brands'], queryFn: listBrands });

  const router = useRouter();
  const pathname = usePathname() ?? '';
  const query = (useSearchParams() ?? new URLSearchParams()).toString();

  // Фильтры живут в URL, чтобы сохраняться после обновления страницы.
  const searchParams = new URLSearchParams(query);
  const stores = useStores();
  const storeFilter = searchParams.get('storeId') ?? '';
  const categoryFilter = searchParams.get('categoryId') ?? '';
  const search = searchParams.get('search') ?? '';
  const page = Math.max(0, Number(searchParams.get('page') ?? '1') - 1) || 0;

  const [searchInput, setSearchInput] = useState(search);
  const debouncedSearch = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);

  function commit(next: URLSearchParams) {
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function updateParams(patch: Record<string, string>) {
    const next = new URLSearchParams(query);
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete('page');
    commit(next);
  }

  function setPage(nextPage: number) {
    const next = new URLSearchParams(query);
    if (nextPage <= 0) next.delete('page');
    else next.set('page', String(nextPage + 1));
    commit(next);
  }

  useEffect(() => {
    const next = debouncedSearch.trim();
    const params = new URLSearchParams(query);
    if (next === (params.get('search') ?? '')) return;
    if (next) params.set('search', next);
    else params.delete('search');
    params.delete('page');
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [debouncedSearch, query, pathname, router]);

  const hasFilter = Boolean(categoryFilter || search);

  const {
    data: pageData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['admin-product-groups', { storeFilter, categoryId: categoryFilter, search, page }],
    queryFn: () =>
      listProductGroups({
        storeId: storeFilter ? Number(storeFilter) : undefined,
        categoryId: categoryFilter ? Number(categoryFilter) : undefined,
        search: search || undefined,
        page,
        size: PAGE_SIZE,
        includeImages: false,
      }),
    enabled: hasFilter,
  });

  const [mode, setMode] = useState<FormMode>({ kind: 'create' });
  const [modalOpen, setModalOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photos = useProductPhotoDrafts();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [groupForm, setGroupForm] = useState(EMPTY_GROUP_FORM);
  const [deleteTarget, setDeleteTarget] = useState<ProductVariantResponse | null>(null);
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  // Снимок на момент открытия: по нему решаем, есть ли что терять при закрытии.
  const [initialForm, setInitialForm] = useState<FormState>(EMPTY_FORM);
  const [initialGroupForm, setInitialGroupForm] = useState(EMPTY_GROUP_FORM);
  const [addTarget, setAddTarget] = useState<ProductGroupRowResponse | null>(null);
  const [groupTarget, setGroupTarget] = useState<ProductGroupRowResponse | null>(null);
  const [optionTarget, setOptionTarget] = useState<CategoryAttributeResponse | null>(null);

  // Набор атрибутов определяется категорией формы, а не фильтром списка.
  const formCategoryId = form.categoryId ? Number(form.categoryId) : undefined;

  const {
    data: bindings,
    isLoading: bindingsLoading,
    isError: bindingsError,
    refetch: refetchBindings,
  } = useQuery({
    queryKey: ['admin-category-attributes', formCategoryId],
    queryFn: () => listCategoryAttributes(formCategoryId!),
    enabled: modalOpen && formCategoryId !== undefined,
  });

  const optionAttributeIds = bindings?.filter((b) => b.attributeType === 'OPTION').map((b) => b.attributeId) ?? [];

  const optionQueries = useQueries({
    queries: optionAttributeIds.map((id) => ({
      queryKey: ['admin-attribute-options', id],
      queryFn: () => listAttributeOptions(id),
      enabled: modalOpen,
    })),
  });
  const optionsByAttributeId = new Map(optionAttributeIds.map((id, index) => [id, optionQueries[index].data]));

  // Оси берутся из строки списка — догружать их отдельным запросом не нужно.
  const axisSlugs = (mode.kind === 'create' ? [] : mode.group.axes).map((axis) => axis.attributeSlug);

  function invalidate() {
    return queryClient.invalidateQueries({ queryKey: ['admin-product-groups'] });
  }

  function invalidateGroup(groupId: number) {
    return Promise.all([
      invalidate(),
      queryClient.invalidateQueries({ queryKey: ['admin-product-group', groupId] }),
      queryClient.invalidateQueries({ queryKey: ['admin-products-all'] }),
    ]);
  }

  function updateOptionInForm(previous: string | null, next: string | null) {
    if (!optionTarget) return;
    const slug = optionTarget.attributeSlug;
    function apply(current: FormState) {
      if (previous !== null && current.attributes[slug] !== previous) return current;
      return { ...current, attributes: { ...current.attributes, [slug]: next ?? '' } };
    }

    setForm(apply);
    if (previous !== null && next !== null && previous !== next) {
      setInitialForm(apply);
      void invalidate();
    }
  }

  function invalidateProductCounts() {
    return Promise.all([
      invalidate(),
      queryClient.invalidateQueries({ queryKey: ['admin-category-product-counts'] }),
    ]);
  }

  const createMutation = useMutation({ mutationFn: createVariant, onSuccess: invalidateProductCounts });
  const siblingMutation = useMutation({
    mutationFn: (vars: { sourceId: number; body: ProductVariantSiblingRequest }) =>
      createVariantSibling(vars.sourceId, vars.body),
    onSuccess: invalidateProductCounts,
  });
  const updateMutation = useMutation({
    mutationFn: (vars: { id: number; body: ProductVariantUpdateRequest }) => updateVariant(vars.id, vars.body),
    onSuccess: (saved, { body }) => body.group ? invalidateGroup(saved.groupId) : invalidate(),
  });
  const groupFieldsMutation = useMutation({
    mutationFn: (vars: { id: number; body: ProductGroupRequest }) => updateProductGroup(vars.id, vars.body),
    onSuccess: (saved) => invalidateGroup(saved.id),
  });
  const deleteMutation = useMutation({ mutationFn: deleteVariant, onSuccess: invalidateProductCounts });

  function attributesToForm(source: Record<string, AttributeValue>): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(source)) {
      result[key] = value === null || value === undefined ? '' : String(value);
    }
    return result;
  }

  function openForm(nextForm: FormState, nextGroup = EMPTY_GROUP_FORM) {
    setPhotoError(null);
    createMutation.reset();
    siblingMutation.reset();
    updateMutation.reset();
    groupFieldsMutation.reset();
    setForm(nextForm);
    setGroupForm(nextGroup);
    setInitialForm(nextForm);
    setInitialGroupForm(nextGroup);
    setModalOpen(true);
  }

  function openCreate() {
    setMode({ kind: 'create' });
    openForm({ ...EMPTY_FORM, categoryId: categoryFilter });
  }

  function openEdit(group: ProductGroupRowResponse, variant: ProductVariantResponse) {
    setMode({ kind: 'edit', group, variant });
    openForm({
      name: variant.name,
      slug: variant.slug,
      sku: variant.sku,
      price: variant.price.toString(),
      oldPrice: variant.oldPrice?.toString() ?? '',
      stockQuantity: variant.stockQuantity.toString(),
      weightKg: variant.weightKg?.toString() ?? '',
      active: variant.active,
      categoryId: variant.categoryId.toString(),
      attributes: attributesToForm(variant.attributes),
    }, groupToForm(group));
  }

  /**
   * Новое исполнение модели. Характеристики и цена копируются с первого исполнения (оно базовое),
   * а имя, артикул и slug остаются пустыми: имя соседа описывает именно его исполнение
   * («…, хром») и легко уехало бы в новую позицию незамеченным.
   */
  function openSibling(group: ProductGroupRowResponse) {
    const source = group.variants[0];
    if (!source) return;
    setMode({ kind: 'sibling', group, source });
    openForm({
      name: '',
      slug: '',
      sku: '',
      price: source.price.toString(),
      oldPrice: source.oldPrice?.toString() ?? '',
      stockQuantity: '0',
      weightKg: source.weightKg?.toString() ?? '',
      active: source.active,
      categoryId: source.categoryId.toString(),
      attributes: attributesToForm(source.attributes),
    }, groupToForm(group));
  }

  /**
   * Артикул и slug намеренно не трогаем: их задаёт администратор, slug — штатной кнопкой
   * генерации. Наличие источника тоже игнорируем, остаток ставим свой.
   */
  function applyExternal(data: ExternalProductResponse) {
    setForm((f) => ({
      ...f,
      name: data.name,
      price: data.price.toString(),
      stockQuantity: IMPORTED_STOCK_QUANTITY,
      attributes: { ...f.attributes, ...attributesToForm(data.attributes) },
    }));
    if (mode.kind === 'create') {
      setGroupForm((g) => ({
        ...g,
        brandId: data.brandId !== null ? data.brandId.toString() : g.brandId,
        description: data.description,
        warrantyYears: data.warrantyYears?.toString() ?? g.warrantyYears,
      }));
    }
  }

  /**
   * Форма заполняется долго, а клик мимо модалки или Esc закрывали её молча.
   * Закрытие спрашивают всегда — кроме успешного сохранения, оно закрывает напрямую.
   */
  function requestClose() {
    // Esc долетает и до формы, и до подтверждения: без guard'а второе открывалось бы заново.
    if (closeConfirmOpen || saveStatus) return;
    const changed =
      photos.drafts.length > 0 ||
      !sameForm(form, initialForm) ||
      !sameGroupForm(groupForm, initialGroupForm);
    if (!changed) {
      setModalOpen(false);
      return;
    }
    setCloseConfirmOpen(true);
  }

  function discardAndClose() {
    photos.clear();
    setCloseConfirmOpen(false);
    setModalOpen(false);
  }

  function collectAttributes(): Record<string, AttributeValue> {
    const attributes: Record<string, AttributeValue> = {};
    for (const binding of bindings ?? []) {
      const raw = form.attributes[binding.attributeSlug];
      if (raw === '' || raw === undefined) continue;
      if (binding.attributeType === 'NUMBER') attributes[binding.attributeSlug] = Number(raw);
      else if (binding.attributeType === 'BOOLEAN') attributes[binding.attributeSlug] = raw === 'true';
      else attributes[binding.attributeSlug] = raw;
    }
    return attributes;
  }

  const variantChanged = !sameForm(form, initialForm);
  const savesVariant = mode.kind !== 'edit' || variantChanged;
  const canSave = Boolean(formCategoryId) && (!savesVariant || bindings !== undefined);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (saveStatus || !canSave) return;

    const common = {
      name: form.name,
      slug: form.slug,
      sku: form.sku,
      price: Number(form.price),
      oldPrice: form.oldPrice ? Number(form.oldPrice) : null,
      stockQuantity: Number(form.stockQuantity) || 0,
      weightKg: form.weightKg ? Number(form.weightKg) : null,
      active: form.active,
      attributes: collectAttributes(),
    };

    setSaveStatus('Сохранение товара…');
    setPhotoError(null);
    try {
      const fields: ProductGroupRequest = {
        name: groupForm.name.trim(),
        brandId: groupForm.brandId ? Number(groupForm.brandId) : null,
        description: groupForm.description || null,
        warrantyYears: groupForm.warrantyYears ? Number(groupForm.warrantyYears) : null,
      };
      let saved: ProductVariantResponse;
      if (mode.kind === 'edit') {
        updateMutation.reset();
        groupFieldsMutation.reset();
        const groupChanged = !sameGroupForm(groupForm, initialGroupForm);
        if (variantChanged) {
          const updated = await updateMutation.mutateAsync({
            id: mode.variant.id,
            body: groupChanged ? { ...common, group: { id: mode.group.id, fields } } : common,
          }).catch(() => null);
          if (!updated) return;
          saved = updated;
        } else if (groupChanged) {
          const updated = await groupFieldsMutation.mutateAsync({ id: mode.group.id, body: fields }).catch(() => null);
          if (!updated) return;
          saved = {
            ...mode.variant,
            brandId: updated.brandId,
            description: updated.description,
            warrantyYears: updated.warrantyYears,
          };
        } else {
          saved = mode.variant;
        }
      } else {
        const creating = mode.kind === 'sibling'
          ? siblingMutation.mutateAsync({ sourceId: mode.source.id, body: common })
          : createMutation.mutateAsync({
              ...common,
              groupName: fields.name || null,
              categoryId: Number(form.categoryId),
              brandId: fields.brandId,
              description: fields.description,
              warrantyYears: fields.warrantyYears,
            });
        const created = await creating.catch(() => null);
        if (!created) return;
        saved = created;
      }

      if (photos.drafts.length > 0) {
        const group = mode.kind === 'create'
          ? {
              id: saved.groupId,
              name: groupForm.name.trim() || null,
              brandId: saved.brandId,
              categoryId: saved.categoryId,
              description: saved.description,
              warrantyYears: saved.warrantyYears,
              variantTotal: 1,
              axes: [],
              variants: [saved],
            }
          : mode.kind === 'edit' ? {
              ...mode.group,
              name: fields.name || null,
              brandId: saved.brandId,
              description: saved.description,
              warrantyYears: saved.warrantyYears,
            } : mode.group;
        setMode({ kind: 'edit', group, variant: saved });
        setInitialForm(form);
        setInitialGroupForm(groupForm);
        try {
          for (const [index, draft] of photos.drafts.entries()) {
            setSaveStatus(`Загрузка фото ${index + 1} из ${photos.drafts.length}…`);
            try {
              if (draft.section === 'variant') await uploadVariantImage(saved.id, draft.file);
              else await uploadGroupImage(saved.groupId, draft.file);
            } catch (error) {
              setPhotoError(`Не удалось загрузить «${draft.file.name}». ${formError(error) ?? ''}`.trim());
              return;
            }
            photos.remove(draft.image.id);
          }
        } finally {
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: ['admin-variant-images', saved.id] }),
            queryClient.invalidateQueries({ queryKey: ['admin-group-images', saved.groupId] }),
          ]);
        }
      }
      setModalOpen(false);
    } finally {
      setSaveStatus(null);
    }
  }

  const activeMutation =
    mode.kind === 'sibling' ? siblingMutation : mode.kind === 'edit' ? updateMutation : createMutation;

  const saveError = formError(activeMutation.error ?? groupFieldsMutation.error);
  const groupNameError = mode.kind === 'create'
    ? fieldError(createMutation.error, 'groupName')
    : fieldError(groupFieldsMutation.error, 'name') ?? fieldError(updateMutation.error, 'group.fields.name');
  const warrantyError = mode.kind === 'create'
    ? fieldError(createMutation.error, 'warrantyYears')
    : fieldError(groupFieldsMutation.error, 'warrantyYears') ?? fieldError(updateMutation.error, 'group.fields.warrantyYears');

  const modalTitle =
    mode.kind === 'sibling' ? 'Новое исполнение' : mode.kind === 'edit' ? 'Редактировать товар' : 'Новый товар';

  const brandNames = new Map(brands?.map((brand) => [brand.id, brand.name]));
  const countsByCategory = new Map(counts?.map(({ categoryId, count }) => [categoryId, count]));
  const visibleCategories = categories?.filter((c) => !storeFilter || String(c.storeId) === storeFilter);
  const totalCount = counts?.filter(({ categoryId }) => visibleCategories?.some((c) => c.id === categoryId)).reduce((total, { count }) => total + count, 0);
  const categoryOptions = [
    { value: '', label: 'Все категории', count: totalCount },
    ...(visibleCategories?.map((category) => ({
      value: String(category.id),
      label: category.name,
      count: countsByCategory.get(category.id),
    })) ?? []),
  ].map((option) => ({
    ...option,
    summaryLabel: option.count === undefined ? option.label : `${option.label} (${option.count})`,
  }));
  const selectedCategory = categoryOptions.find(({ value }) => value === categoryFilter);

  return (
    <div className="admin-page products-page">
      <div className="container">
        <div className="admin-page__header products-page__header">
          <h1>Товары</h1>
          <div className="products-page__filters">
            <StoreSelect filter value={storeFilter} onChange={(storeId) => updateParams({ storeId, categoryId: '' })} />
            <div className="admin-form-field">
              <Select
                id="product-category-filter"
                ariaLabel={selectedCategory ? `Категория: ${selectedCategory.summaryLabel}` : 'Категория'}
                options={categoryOptions}
                value={categoryFilter}
                onChange={(value) => updateParams({ categoryId: value })}
              />
            </div>
            <div className="admin-form-field">
              <input
                id="product-search"
                aria-label="Поиск"
                className="filter-text-input"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Название или артикул"
                autoComplete="off"
              />
            </div>
          </div>
          <Button size="sm" onClick={openCreate} disabled={!categories || categories.length === 0}>
            <PlusIcon width={16} height={16} />
            Добавить товар
          </Button>
        </div>
      </div>

      <div className="container-fluid">
        {!hasFilter && (
          <div className="admin-empty">Выберите категорию или введите запрос, чтобы увидеть товары.</div>
        )}

        {hasFilter && isError && <ErrorState description="Не удалось загрузить товары." onRetry={refetch} />}

        {hasFilter && !isError && (
          <div className="admin-table-wrap products-page__table-wrap">
            <table className="admin-table products-page__table" aria-busy={isLoading}>
              <colgroup>
                <col className="products-page__col--id" />
                <col />
                <col className="products-page__col--sku" />
                <col className="products-page__col--price" />
                <col className="products-page__col--stock" />
                <col className="products-page__col--status" />
                <col className="products-page__col--brand" />
                <col className="products-page__col--updated" />
                <col className="products-page__col--actions" />
              </colgroup>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Название</th>
                  <th>Артикул</th>
                  <th>Цена</th>
                  <th>Остаток</th>
                  <th>Статус</th>
                  <th>Бренд</th>
                  <th>Обновлён</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {isLoading && <tr><td colSpan={9}><AdminLoading label="Загрузка товаров…" /></td></tr>}
                {pageData?.content.map((group) => (
                  <Fragment key={group.id}>
                    <tr className="products-page__group-row">
                      <td className="mono-num">{group.id}</td>
                      <td colSpan={8}>
                        <div className="products-page__group-head">
                          {group.name && <span className="products-page__group-title">{group.name}</span>}
                          <div className="products-page__group-details">
                            <span className="products-page__group-meta">{shownCount(group)}</span>
                            {group.axes.length > 0 && (
                              <span className="products-page__group-meta">
                                различает: {group.axes.map((axis) => axis.attributeName).join(', ')}
                              </span>
                            )}
                            <button
                              type="button"
                              className="admin-table__icon-btn products-page__group-settings"
                              onClick={() => setGroupTarget(group)}
                              aria-label="Настроить различия исполнений"
                              title="Настроить различия исполнений"
                            >
                              <SettingsIcon width={16} height={16} />
                            </button>
                          </div>
                          {group.axes.length === 0 && group.variantTotal > 1 && (
                            <span className="admin-form-error">оси не заданы</span>
                          )}
                          <div className="admin-table__actions products-page__group-actions">
                            <button
                              type="button"
                              className="admin-table__link-btn"
                              onClick={() => setAddTarget(group)}
                            >
                              Добавить исполнение
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                    {group.variants.map((variant) => (
                      <tr
                        key={variant.id}
                        className="products-page__variant-row"
                        tabIndex={0}
                        onKeyDown={(event) => {
                          if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
                          event.preventDefault();
                          openEdit(group, variant);
                        }}
                        onClick={(event) => {
                          if (event.target instanceof Element && event.target.closest('button, a')) return;
                          if (window.getSelection()?.isCollapsed === false) return;
                          openEdit(group, variant);
                        }}
                      >
                        <td className="mono-num">{variant.id}</td>
                        <td>{variant.name}</td>
                        <td className="mono-num">{variant.sku}</td>
                        <td className="mono-num">{formatPrice(variant.price)}</td>
                        <td className="mono-num">{variant.stockQuantity}</td>
                        <td>
                          <span className={`admin-status-dot ${variant.active ? 'admin-status-dot--active' : 'admin-status-dot--inactive'}`}>
                            {variant.active ? 'Активен' : 'Скрыт'}
                          </span>
                        </td>
                        <td>{(variant.brandId !== null && brandNames.get(variant.brandId)) || '—'}</td>
                        <td className="products-page__updated">
                          <time className="mono-num" dateTime={variant.updatedAt}>{formatOrderCreatedAt(variant.updatedAt, 'short')}</time>
                        </td>
                        <td className="products-page__actions">
                          <div className="admin-table__actions">
                            <button
                              type="button"
                              className="admin-table__icon-btn admin-table__icon-btn--danger"
                              onClick={() => setDeleteTarget(variant)}
                              aria-label="Удалить"
                            >
                              <TrashIcon width={16} height={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
            {!isLoading && pageData?.content.length === 0 && (
              <div className="admin-empty">{search ? 'Ничего не найдено.' : 'Товаров пока нет.'}</div>
            )}
          </div>
        )}

        {hasFilter && pageData && <Pagination page={page} totalPages={pageData.totalPages} onChange={setPage} />}
      </div>

      <Modal
        open={modalOpen}
        onClose={requestClose}
        title={modalTitle}
        size="full"
        headerAction={mode.kind === 'edit' && (
          <Link
            href={`/product/${mode.variant.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            prefetch={false}
            className="products-page__storefront-link"
          >
            Посмотреть на витрине
            <ArrowRightIcon width={14} height={14} />
          </Link>
        )}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={requestClose} disabled={Boolean(saveStatus)}>
              Отмена
            </Button>
            <Button size="sm" type="submit" form="product-variant-form" disabled={Boolean(saveStatus) || !canSave}>
              Сохранить
            </Button>
          </>
        }
      >
        {saveStatus && (
          <div className="products-page__saving">
            <AdminLoading label={saveStatus} />
          </div>
        )}
        <form id="product-variant-form" className="admin-form products-page__form" onSubmit={handleSubmit}
          aria-busy={Boolean(saveStatus)} inert={Boolean(saveStatus)}>
          <div className="products-page__form-col">
            {saveError && <div className="admin-banner-error">{saveError}</div>}

            {mode.kind !== 'edit' && (
              <ExternalSourceField categoryId={form.categoryId} onFilled={applyExternal} />
            )}

            <div className="admin-form-field">
              <label htmlFor="product-name">Название<RequiredMark /></label>
              <textarea
                id="product-name"
                rows={2}
                className="products-page__name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
              {fieldError(activeMutation.error, 'name') && (
                <span className="admin-form-error">{fieldError(activeMutation.error, 'name')}</span>
              )}
            </div>

            <SlugField
              id="product-slug"
              value={form.slug}
              source={form.name}
              onChange={(slug) => setForm((f) => ({ ...f, slug }))}
              required
              error={fieldError(activeMutation.error, 'slug')}
            />

            <div className="admin-form-row">
              <div className="admin-form-field">
                <label htmlFor="product-sku">Артикул<RequiredMark /></label>
                <input
                  id="product-sku"
                  className="filter-text-input mono-num"
                  value={form.sku}
                  onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                  required
                />
                {fieldError(activeMutation.error, 'sku') && (
                  <span className="admin-form-error">{fieldError(activeMutation.error, 'sku')}</span>
                )}
              </div>
              <div className="admin-form-field">
                <label htmlFor="product-price">
                  Цена, <CurrencySymbol />
                  <RequiredMark />
                </label>
                <input
                  id="product-price"
                  type="number"
                  onWheel={blurOnWheel}
                  step="0.01"
                  className="filter-text-input mono-num"
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  required
                />
                {fieldError(activeMutation.error, 'price') && (
                  <span className="admin-form-error">{fieldError(activeMutation.error, 'price')}</span>
                )}
              </div>
              <div className="admin-form-field">
                <label htmlFor="product-old-price">
                  Была, <CurrencySymbol />
                </label>
                <input
                  id="product-old-price"
                  type="number"
                  onWheel={blurOnWheel}
                  step="0.01"
                  className="filter-text-input mono-num"
                  value={form.oldPrice}
                  onChange={(e) => setForm((f) => ({ ...f, oldPrice: e.target.value }))}
                  placeholder="без скидки"
                />
                {fieldError(activeMutation.error, 'oldPrice') && (
                  <span className="admin-form-error">{fieldError(activeMutation.error, 'oldPrice')}</span>
                )}
              </div>
            </div>

            <div className="admin-form-row">
              <div className="admin-form-field">
                <label htmlFor="product-stock">Остаток, шт.</label>
                <input
                  id="product-stock"
                  type="number"
                  onWheel={blurOnWheel}
                  className="filter-text-input mono-num"
                  value={form.stockQuantity}
                  onChange={(e) => setForm((f) => ({ ...f, stockQuantity: e.target.value }))}
                />
              </div>
              <div className="admin-form-field">
                <label htmlFor="product-weight">Вес, кг</label>
                <input
                  id="product-weight"
                  type="number"
                  onWheel={blurOnWheel}
                  step="0.001"
                  className="filter-text-input mono-num"
                  value={form.weightKg}
                  onChange={(e) => setForm((f) => ({ ...f, weightKg: e.target.value }))}
                />
              </div>
            </div>

            <label className="admin-form-checkbox">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
              />
              Активен (виден в каталоге)
            </label>

            {mode.kind !== 'sibling' && (
              <fieldset className="products-page__shared">
                <legend>Общие характеристики группы</legend>

                <div className="admin-form-field">
                  <label htmlFor="product-group-name">Название группы</label>
                  <input id="product-group-name" className="filter-text-input" value={groupForm.name}
                    maxLength={255} onChange={(e) => setGroupForm((g) => ({ ...g, name: e.target.value }))} />
                  {groupNameError && <span className="admin-form-error">{groupNameError}</span>}
                </div>

                <div className="admin-form-row">
                  <div className="admin-form-field">
                    <label htmlFor="product-category">Категория{mode.kind === 'create' && <RequiredMark />}</label>
                    {mode.kind === 'create' ? (
                      <Select
                        id="product-category"
                        options={categories?.map((c) => ({ value: String(c.id), label: c.name + ' — ' + (stores.find((store) => store.id === c.storeId)?.name ?? '') })) ?? []}
                        value={form.categoryId}
                        onChange={(value) => setForm((f) => ({ ...f, categoryId: value, attributes: {} }))}
                        placeholder="Выберите категорию"
                        portal
                        searchable
                        searchPlaceholder="Поиск категории"
                      />
                    ) : (
                      <input id="product-category" className="filter-text-input"
                        value={categories?.find((category) => String(category.id) === form.categoryId)?.name ?? ''}
                        readOnly />
                    )}
                  </div>
                  <div className="admin-form-field">
                    <label htmlFor="product-brand">Бренд</label>
                    <Select
                      id="product-brand"
                      options={[{ value: '', label: 'Без бренда' }, ...(brands?.map((b) => ({ value: String(b.id), label: b.name })) ?? [])]}
                      value={groupForm.brandId}
                      onChange={(value) => setGroupForm((g) => ({ ...g, brandId: value }))}
                      portal
                      searchable
                      searchPlaceholder="Поиск бренда"
                    />
                  </div>
                </div>

                <WarrantyField
                  id="product-warranty-years"
                  value={groupForm.warrantyYears}
                  onChange={(value) => setGroupForm((g) => ({ ...g, warrantyYears: value }))}
                  error={warrantyError}
                />

                <div className="admin-form-field">
                  <label htmlFor="product-description">Описание</label>
                  <textarea
                    id="product-description"
                    rows={10}
                    value={groupForm.description}
                    onChange={(e) => setGroupForm((g) => ({ ...g, description: e.target.value }))}
                  />
                </div>
              </fieldset>
            )}
          </div>

          <div className="products-page__form-col">
            <div className="admin-form-field">
              <label>Характеристики категории</label>
            </div>
            {bindingsLoading ? (
              <AdminLoading label="Загрузка характеристик…" />
            ) : bindingsError && !bindings ? (
              <ErrorState description="Не удалось загрузить характеристики категории." onRetry={refetchBindings} />
            ) : bindings && bindings.length > 0 ? (
              <div className="products-page__attributes">
                {bindings.map((binding) => (
                  <AttributeField
                    key={binding.attributeSlug}
                    binding={binding}
                    value={form.attributes[binding.attributeSlug] ?? ''}
                    options={optionsByAttributeId.get(binding.attributeId)}
                    onManageOptions={() => setOptionTarget(binding)}
                    onChange={(value) =>
                      setForm((f) => ({ ...f, attributes: { ...f.attributes, [binding.attributeSlug]: value } }))
                    }
                    error={fieldError(activeMutation.error, binding.attributeSlug)}
                    isAxis={axisSlugs.includes(binding.attributeSlug)}
                  />
                ))}
              </div>
            ) : (
              <span className="products-page__form-hint">
                {form.categoryId
                  ? 'У категории нет характеристик.'
                  : 'Выберите категорию — её характеристики появятся здесь.'}
              </span>
            )}
          </div>
          <div className="products-page__form-col">
            <ProductImagesEditor
              variantId={mode.kind === 'edit' ? mode.variant.id : undefined}
              groupId={mode.kind === 'create' ? undefined : mode.group.id}
              productName={form.name}
              drafts={photos.drafts}
              queueUploads={mode.kind !== 'edit' || photos.drafts.length > 0}
              onQueue={photos.add}
              onRemoveDraft={photos.remove}
              onMoveDraft={photos.move}
              saveError={photoError}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={closeConfirmOpen}
        title="Закрыть без сохранения?"
        description="Несохранённые поля и незагруженные фото будут потеряны."
        confirmLabel="Закрыть"
        onCancel={() => setCloseConfirmOpen(false)}
        onConfirm={discardAndClose}
      />

      {optionTarget && (
        <Modal
          open
          portal
          onClose={() => setOptionTarget(null)}
          title={`Значения: ${optionTarget.attributeName}`}
        >
          <AttributeOptionsEditor
            attributeId={optionTarget.attributeId}
            onValueChange={updateOptionInForm}
          />
        </Modal>
      )}

      {addTarget && (
        <ProductTransferModal
          target={addTarget}
          onCreate={() => { openSibling(addTarget); setAddTarget(null); }}
          onConfigure={() => { setGroupTarget(addTarget); setAddTarget(null); }}
          onClose={() => setAddTarget(null)}
        />
      )}

      {groupTarget && (
        <ProductGroupModal
          group={groupTarget}
          onClose={() => setGroupTarget(null)}
          onSaved={() => {
            setGroupTarget(null);
            void invalidateGroup(groupTarget.id);
          }}
        />
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Удалить товар?"
        description={`Товар «${deleteTarget?.name}» будет удалён безвозвратно.`}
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

/** Под поиском показана часть модели, и счётчик обязан говорить, какая именно. */
function shownCount(group: ProductGroupRowResponse): string {
  return group.variants.length < group.variantTotal
    ? `${group.variants.length} из ${variantCount(group.variantTotal)}`
    : variantCount(group.variantTotal);
}

function variantCount(count: number): string {
  const tail = count % 100 >= 11 && count % 100 <= 14 ? 0 : count % 10;
  if (tail === 1) return `${count} исполнение`;
  if (tail >= 2 && tail <= 4) return `${count} исполнения`;
  return `${count} исполнений`;
}

function WarrantyField({ id, value, onChange, error }: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error: string | undefined;
}) {
  return (
    <div className="admin-form-field">
      <label htmlFor={id}>Гарантия, лет</label>
      <input
        id={id}
        type="number"
        min={1}
        max={2147483647}
        step={1}
        onWheel={blurOnWheel}
        className="filter-text-input mono-num"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <span className="admin-form-error">{error}</span>}
    </div>
  );
}

interface ProductGroupModalProps {
  group: ProductGroupRowResponse;
  onClose: () => void;
  onSaved: () => void;
}

function ProductGroupModal({ group, onClose, onSaved }: ProductGroupModalProps) {
  const savedAxisSlugs = group.axes.map((axis) => axis.attributeSlug);
  const [axisSlugs, setAxisSlugs] = useState<string[]>(savedAxisSlugs);
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);

  const { data: bindings } = useQuery({
    queryKey: ['admin-category-attributes', group.categoryId],
    queryFn: () => listCategoryAttributes(group.categoryId),
  });

  const axesMutation = useMutation({
    mutationFn: (body: ProductGroupAxisRequest[]) => replaceProductGroupAxes(group.id, body),
  });

  const axesChanged =
    axisSlugs.length !== savedAxisSlugs.length ||
    axisSlugs.some((slug) => !savedAxisSlugs.includes(slug));

  function handleSubmit(e: FormEvent) {
    e.preventDefault();

    // Порядок осей — порядок атрибутов категории; он же задаёт порядок групп
    // в переключателе исполнений на витрине.
    const axesBody: ProductGroupAxisRequest[] = (bindings ?? [])
      .filter((binding) => axisSlugs.includes(binding.attributeSlug))
      .map((binding, index) => ({ attributeId: binding.attributeId, sortOrder: index }));

    if (!axesChanged) {
      onClose();
      return;
    }
    axesMutation.mutate(axesBody, { onSuccess: onSaved });
  }

  const isPending = axesMutation.isPending;
  const error = formError(axesMutation.error);

  function requestClose() {
    if (closeConfirmOpen || isPending) return;
    if (!axesChanged) {
      onClose();
      return;
    }
    setCloseConfirmOpen(true);
  }

  return (
    <>
      <Modal
        open
        onClose={requestClose}
        title={groupTitle(group)}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={requestClose} disabled={isPending}>
              Отмена
            </Button>
            <Button size="sm" type="submit" form="product-group-form" disabled={isPending}>
              Сохранить
            </Button>
          </>
        }
      >
        <form id="product-group-form" className="admin-form" onSubmit={handleSubmit}>
          {error && <div className="admin-banner-error">{error}</div>}
          <fieldset className="products-page__shared" disabled={isPending}>
            <legend>Что различает исполнения</legend>
            {bindings && bindings.length > 0 ? (
              bindings.map((binding) => (
                <label key={binding.attributeSlug} className="admin-form-checkbox">
                  <input
                    type="checkbox"
                    checked={axisSlugs.includes(binding.attributeSlug)}
                    onChange={(e) =>
                      setAxisSlugs((slugs) =>
                        e.target.checked
                          ? [...slugs, binding.attributeSlug]
                          : slugs.filter((slug) => slug !== binding.attributeSlug),
                      )
                    }
                  />
                  {binding.attributeName}
                </label>
              ))
            ) : (
              <span className="products-page__form-hint">У категории нет характеристик.</span>
            )}
          </fieldset>
        </form>
      </Modal>

      <ConfirmDialog
        open={closeConfirmOpen}
        title="Закрыть без сохранения?"
        description="Изменения модели будут потеряны."
        confirmLabel="Закрыть"
        onCancel={() => setCloseConfirmOpen(false)}
        onConfirm={onClose}
      />
    </>
  );
}

interface AttributeFieldProps {
  binding: CategoryAttributeResponse;
  value: string;
  options: AttributeOptionResponse[] | undefined;
  onChange: (value: string) => void;
  onManageOptions: () => void;
  error?: string;
  isAxis: boolean;
}

function AttributeField({ binding, value, options, onChange, onManageOptions, error, isAxis }: AttributeFieldProps) {
  const id = useId();
  const className = isAxis ? 'admin-form-field products-page__attribute--axis' : 'admin-form-field';
  // Единица измерения у числовых лежит отдельной колонкой — в подписи её иначе не видно.
  const unit = binding.attributeType === 'NUMBER' && binding.attributeUnit ? ` (${binding.attributeUnit})` : '';

  const label = (
    <>
      {binding.attributeName}
      {unit}
      {binding.required && <RequiredMark />}
    </>
  );

  // Пометка, а не переключатель: набор осей — свойство модели и правится в её форме.
  const axisNote = isAxis && <span className="products-page__axis">Различает исполнения</span>;

  // BOOLEAN селектом, а не чекбоксом: чекбокс не отличает «не заполнено» от «Нет».
  // «Да»/«Нет» — те же подписи, что показывает витрина (formatAttributeValue).
  if (binding.attributeType === 'BOOLEAN' || binding.attributeType === 'OPTION') {
    const selectOptions =
      binding.attributeType === 'BOOLEAN'
        ? [
            { value: '', label: '—' },
            { value: 'true', label: 'Да' },
            { value: 'false', label: 'Нет' },
          ]
        : [
            { value: '', label: '—' },
            ...(options?.map((option) => ({ value: option.value, label: option.value })) ?? []),
          ];

    return (
      <div className={className}>
        <label htmlFor={id}>{label}</label>
        {/* Поиск только у OPTION: у BOOLEAN в списке три пункта, строка ввода там мешает. */}
        <Select
          id={id}
          options={selectOptions}
          value={value}
          onChange={onChange}
          portal
          placeholder={binding.attributeType === 'OPTION' ? value : undefined}
          searchable={binding.attributeType === 'OPTION'}
          searchPlaceholder="Поиск значения"
          panelAction={binding.attributeType === 'OPTION'
            ? { label: 'Управление значениями', onClick: onManageOptions }
            : undefined}
        />
        {axisNote}
        {error && <span className="admin-form-error">{error}</span>}
      </div>
    );
  }

  return (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={binding.attributeType === 'NUMBER' ? 'number' : 'text'}
        onWheel={binding.attributeType === 'NUMBER' ? blurOnWheel : undefined}
        className="filter-text-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {axisNote}
      {error && <span className="admin-form-error">{error}</span>}
    </div>
  );
}
