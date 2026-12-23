export type AttributeType = 'NUMBER' | 'BOOLEAN' | 'OPTION';

export type AttributeValue = string | number | boolean;

export interface ErrorResponse {
  message: string;
  errors: Record<string, string> | null;
}

// ---- Авторизация администратора (ADMIN-AUTH-SPEC.md, api.md §0) ----

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface CreateAdminRequest {
  email: string;
}

export interface CreateAdminResponse {
  email: string;
  temporaryPassword: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// ---- Каталог (публичное API) ----

export interface CatalogFilterAttributeResponse {
  name: string;
  slug: string;
  type: AttributeType;
  unit: string | null;
  options: string[] | null;
  min: string | null;
  max: string | null;
}

/**
 * Готовый набор для рендера одного фото (см. IMAGE-PIPELINE-SPEC.md, 5.3).
 * Бэкенд подписывает URL и собирает srcset сам — фронт только подставляет значения.
 * Опционально, т.к. пока бэкенд эту секцию не отдаёт (нет фото) — компонент фото
 * должен уметь показать плейсхолдер при отсутствии этого поля.
 */
export interface ProductImageResponse {
  id: number;
  alt: string;
  srcset: string;
  fallback: string;
  zoom: string;
}

export interface VariantCardResponse {
  variantId: number;
  variantSlug: string;
  groupId: number;
  name: string;
  categoryId: number;
  brandId: number | null;
  price: number;
  oldPrice: number | null;
  inStock: boolean;
  attributes: Record<string, AttributeValue>;
  images?: ProductImageResponse[];
}

export interface SitemapEntryResponse {
  slug: string;
  updatedAt: string;
}

export interface SitemapResponse {
  categories: SitemapEntryResponse[];
  products: SitemapEntryResponse[];
}

export type CatalogSort = 'PRICE_ASC' | 'PRICE_DESC' | 'DISCOUNT_DESC' | 'POPULAR_DESC' | 'NEW_DESC';

export interface CatalogProductsQuery {
  categoryId?: number;
  categoryIds?: number[];
  brandIds?: number[];
  priceMin?: number;
  priceMax?: number;
  inStock?: boolean;
  name?: string;
  discounted?: boolean;
  sort?: CatalogSort;
  page?: number;
  size?: number;
  /** slug -> "value" or "value1,value2" (equality/OR) for OPTION/BOOLEAN */
  attributeFilters?: Record<string, string>;
  /** slug -> {min?, max?} for NUMBER attributes */
  attributeRangeFilters?: Record<string, { min?: number; max?: number }>;
}

export interface SearchCategoryFacetResponse {
  id: number;
  name: string;
  slug: string;
}

export interface SearchFacetsResponse {
  brands: BrandResponse[];
  categories: SearchCategoryFacetResponse[];
}

export interface VariantDetailAttributeMeta {
  name: string;
  slug: string;
  type: AttributeType;
  unit: string | null;
  required: boolean;
}

export interface VariantOptionItem {
  variantId: number;
  variantSlug: string;
  /** Сырое значение из JSONB: у BOOLEAN-оси это true/false, у NUMBER — число. */
  value: AttributeValue;
  current: boolean;
  /**
   * Есть ли исполнение, отличающееся от текущего только по этой оси.
   * false — такого сочетания в продаже нет, ссылка ведёт к ближайшему подходящему.
   */
  available: boolean;
  inStock: boolean;
}

export interface VariantOptionGroup {
  attributeSlug: string;
  attributeName: string;
  options: VariantOptionItem[];
}

export interface VariantDetailResponse {
  variantId: number;
  variantSlug: string;
  name: string;
  sku: string;
  price: number;
  oldPrice: number | null;
  stockQuantity: number;
  weightKg: number | null;
  attributes: Record<string, AttributeValue>;
  groupId: number;
  description: string | null;
  warrantyYears: number | null;
  categoryId: number;
  brandId: number | null;
  brandName: string | null;
  attributeMetadata: VariantDetailAttributeMeta[];
  variantOptions: VariantOptionGroup[];
  images?: ProductImageResponse[];
}

// ---- Админское API ----

/** Фото категории. Форма ProductImageResponse без id: отдельной строки под фото нет. */
export interface CategoryImageResponse {
  alt: string;
  srcset: string;
  fallback: string;
  zoom: string;
}

export interface CategoryResponse {
  storeId: number;
  id: number;
  name: string;
  slug: string;
  parentCategoryId: number | null;
  sortOrder: number;
  /** Число активных товаров во всём поддереве категории, а не только привязанных к ней напрямую. */
  productCount: number;
  /** Заводится только у корневых категорий, у остальных всегда null. */
  image: CategoryImageResponse | null;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryProductCountResponse {
  categoryId: number;
  count: number;
}

export interface CategoryRequest {
  storeId: number;
  name: string;
  slug: string;
  parentCategoryId: number | null;
}

export interface BrandResponse {
  id: number;
  name: string;
  slug: string;
  createdAt: string;
}

export interface BrandRequest {
  name: string;
  slug: string;
}

export interface AttributeResponse {
  id: number;
  name: string;
  slug: string;
  type: AttributeType;
  unit: string | null;
}

export interface AttributeRequest {
  name: string;
  slug: string;
  type: AttributeType;
  unit?: string | null;
}

export interface AttributeOptionResponse {
  id: number;
  value: string;
}

export interface AttributeOptionRequest {
  value: string;
}

export interface CategoryAttributeResponse {
  attributeId: number;
  attributeName: string;
  attributeSlug: string;
  attributeType: AttributeType;
  attributeUnit: string | null;
  required: boolean;
  isFilter: boolean;
  sortOrder: number;
}

export interface CategoryAttributeRequest {
  attributeId: number;
  required: boolean;
  isFilter: boolean;
}

export type CategoryAttributeUpdateRequest = Omit<CategoryAttributeRequest, 'attributeId'>;

/** Группа исполнений: сама по себе не заводится, живёт вместе с позициями. */
export interface ProductGroupResponse {
  id: number;
  name: string | null;
  categoryId: number;
  brandId: number | null;
  description: string | null;
  warrantyYears: number | null;
  axes: ProductGroupAxisResponse[];
  variants: ProductGroupVariantResponse[];
  createdAt: string;
  updatedAt: string;
}

/** Ось вариативности — атрибут, по которому различаются исполнения этой группы. */
export interface ProductGroupAxisResponse {
  attributeId: number;
  attributeName: string;
  attributeSlug: string;
  attributeType: AttributeType;
  attributeUnit: string | null;
  sortOrder: number;
}

export interface ProductGroupAxisRequest {
  attributeId: number;
  sortOrder: number;
}

export interface ProductTransferRequest {
  sourceGroupId: number;
  variantIds: number[];
}

export interface ProductTransferConfirmRequest {
  selection: ProductTransferRequest;
  revision: string;
  keepImageIds: number[];
}

interface ProductTransferModel {
  id: number;
  name: string | null;
  brand: string | null;
  description: string | null;
  warrantyYears: number | null;
  count: number;
  axes: string[];
  images: ProductImageAdminResponse[];
  promoCodes: string[];
}

export interface ProductTransferPreview {
  details: {
    source: ProductTransferModel;
    target: ProductTransferModel;
    selected: { id: number; name: string; sku: string }[];
  };
  revision: string;
}

export interface ProductGroupVariantResponse {
  id: number;
  name: string;
  sku: string;
  active: boolean;
  axisValues: Record<string, AttributeValue>;
}

/**
 * Строка списка товаров админки: модель со всеми исполнениями. Страница считает модели,
 * поэтому исполнения одной модели никогда не разрываются пагинацией.
 */
export interface ProductGroupRowResponse {
  id: number;
  name: string | null;
  categoryId: number;
  brandId: number | null;
  description: string | null;
  warrantyYears: number | null;
  /** Полное число исполнений модели: при поиске в variants приходят только совпавшие. */
  variantTotal: number;
  axes: ProductGroupAxisResponse[];
  variants: ProductVariantResponse[];
}

/** Поля модели: общие для всех её исполнений. Категории нет — она неизменяема. */
export interface ProductGroupRequest {
  name: string;
  brandId: number | null;
  description: string | null;
  warrantyYears: number | null;
}

export interface ProductVariantResponse {
  id: number;
  groupId: number;
  name: string;
  slug: string;
  sku: string;
  price: number;
  oldPrice: number | null;
  stockQuantity: number;
  weightKg: number | null;
  active: boolean;
  attributes: Record<string, AttributeValue>;
  categoryId: number;
  brandId: number | null;
  description: string | null;
  warrantyYears: number | null;
  images?: ProductImageResponse[];
  createdAt: string;
  updatedAt: string;
}

/** Заведение новой позиции — вместе с ней создаётся её группа. */
export interface ProductVariantRequest {
  groupName?: string | null;
  name: string;
  slug: string;
  sku: string;
  price: number;
  oldPrice?: number | null;
  stockQuantity: number;
  weightKg?: number | null;
  active: boolean;
  attributes: Record<string, AttributeValue>;
  categoryId: number;
  brandId?: number | null;
  description?: string | null;
  warrantyYears?: number | null;
}

export type ProductVariantUpdateRequest = Omit<ProductVariantRequest,
  'groupName' | 'categoryId' | 'brandId' | 'description' | 'warrantyYears'> & {
  group?: { id: number; fields: ProductGroupRequest };
};

/** Новое исполнение: непереданное копируется с исходной позиции. */
export type ProductVariantSiblingRequest = Omit<ProductVariantRequest, 'groupName' | 'categoryId' | 'brandId' | 'description' | 'warrantyYears'>;

// ---- Импорт из внешнего источника (админка) ----

export interface ExternalProductRequest {
  url: string;
  categoryId: number;
}

/** Характеристика источника, которую не удалось положить на нашу модель. */
export interface ExternalAttributeSkip {
  label: string;
  value: string;
  reason: string;
}

/**
 * Данные для предзаполнения формы товара. Артикула и slug здесь нет намеренно:
 * их задаёт администратор. brandId приходит, только если такой бренд уже заведён.
 */
export interface ExternalProductResponse {
  name: string;
  price: number;
  brandId: number | null;
  brandName: string;
  description: string;
  warrantyYears: number | null;
  attributes: Record<string, AttributeValue>;
  skipped: ExternalAttributeSkip[];
}

// ---- Фото товара (админка) ----

/**
 * Ответ на загрузку/список фото в админке (IMAGE-PIPELINE-SPEC.md, 5.4/5.5).
 * originalUrl — прямая ссылка на оригинал в MinIO (бакет публичный на чтение,
 * см. раздел 2 спеки) — нужна только для превью в гриде админки,
 * реальные srcset для витрины строит бэкенд отдельно (ProductImageResponse).
 */
export interface ProductImageAdminResponse {
  id: number;
  sortOrder: number;
  altText: string | null;
  originalUrl: string;
  thumbnailUrl?: string;
}

export interface ProductImageAltRequest {
  altText?: string | null;
}

// ---- Заказы ----

export type OrderStatus = 'NEW' | 'CONFIRMED' | 'READY' | 'DELIVERED' | 'CANCELLED';

export interface OrderItemRequest {
  productVariantId: number;
  quantity: number;
}

export interface OrderRequest {
  firstName: string;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  postalCode?: string | null;
  city?: string | null;
  paymentMethod: string;
  deliveryMethod: string;
  comment?: string | null;
  /** Код промокода. Скидку сервер считает сам, с фронта сумма не принимается. */
  promoCode?: string | null;
  /** Итог, который видел покупатель. Сервер только сверяет его и при расхождении отвечает 409. */
  expectedTotal?: number | null;
  items: OrderItemRequest[];
}

export interface OrderItemResponse {
  id: number;
  productVariantId: number | null;
  productName: string;
  sku: string;
  price: number;
  oldPrice: number | null;
  salePrice: number;
  discountAmount: number | null;
  lineTotal: number;
  quantity: number;
  image?: ProductImageResponse | null;
}

type AdminOrderItemEdit = { quantity: number } & (
  { id: number; productVariantId?: never } | { productVariantId: number; id?: never }
);

export interface AdminOrderComposition {
  revision: string;
  items: AdminOrderItemEdit[];
  expectedTotal?: number;
}

export interface AdminOrderPromoPreview {
  code: string;
  subtotal: number;
  discountAmount: number;
  totalPrice: number;
}
export interface AdminOrderUpdateRequest {
  firstName: string;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  postalCode?: string | null;
  city?: string | null;
  paymentMethod: string;
  deliveryMethod: string;
  comment?: string | null;
  status: OrderStatus;
  composition?: AdminOrderComposition;
  promoChange?: {
    itemsRevision: string;
    expectedCode: string | null;
    code: string | null;
    expectedTotal: number;
  };
}

export interface OrderResponse {
  storeId: number;
  id: number;
  status: OrderStatus;
  firstName: string;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  postalCode: string | null;
  city: string | null;
  paymentMethod: string;
  deliveryMethod: string;
  comment: string | null;
  /** Снапшот применённого кода, null если промокода не было. */
  promoCode: string | null;
  /** Сумма позиций до скидки. */
  subtotal: number;
  discountAmount: number;
  /** Итог к оплате, всегда subtotal - discountAmount. */
  totalPrice: number;
  createdAt: string;
  items: OrderItemResponse[];
  itemsRevision: string;
}

// ---- Промокоды ----

export interface PromoCodeRequest {
  storeId: number;
  code: string;
  description?: string | null;
  discountValue: number;
  /** Сравнивается с subtotal всей корзины, а не с суммой подходящих позиций. */
  minOrderAmount?: number | null;
  /**
   * LocalDateTime без таймзоны: «2026-06-01T00:00». Это не момент времени в UTC,
   * поэтому строку из <input type="datetime-local"> отправляем как есть — прогон
   * через Date/toISOString сдвинул бы границу действия на смещение часового пояса.
   */
  validFrom?: string | null;
  validUntil?: string | null;
  active: boolean;
  /** Показывать в слайдере на витрине. Независимо от active. */
  publicVisible: boolean;
  /** Область действия. Все три пустые = промокод на весь заказ. */
  categoryIds: number[];
  brandIds: number[];
  productIds: number[];
}

export interface PromoCodeResponse {
  storeId: number;
  id: number;
  code: string;
  description: string | null;
  discountValue: number;
  minOrderAmount: number | null;
  validFrom: string | null;
  validUntil: string | null;
  active: boolean;
  publicVisible: boolean;
  categoryIds: number[];
  brandIds: number[];
  productIds: number[];
  createdAt: string;
}

export type PromoRejectionReason =
  'NOT_FOUND' | 'INACTIVE' | 'NOT_STARTED' | 'EXPIRED' | 'MIN_ORDER_NOT_REACHED' | 'NO_MATCHING_ITEMS';

export interface CartQuoteRequest {
  promoCode: string | null;
  items: OrderItemRequest[];
}

/** available: false — вариант снят с продажи или удалён; цены тогда нет. */
export interface CartQuoteItemResponse {
  productVariantId: number;
  available: boolean;
  price: number | null;
  oldPrice: number | null;
  salePrice: number | null;
  discountAmount: number;
  lineTotal: number | null;
  stockQuantity: number;
}

export interface CartQuotePromoResponse {
  applied: boolean;
  reason: PromoRejectionReason | null;
  message: string | null;
}

/**
 * Суммы — только по позициям, которые можно заказать как есть: доступны и на
 * складе хватает. promo — null, если код не передавали.
 */
export interface CartQuoteResponse {
  items: CartQuoteItemResponse[];
  subtotal: number;
  discountAmount: number;
  totalPrice: number;
  promo: CartQuotePromoResponse | null;
}

export interface PromoCodeBannerResponse {
  discountPercent: number;
  code: string;
  description: string | null;
}

export interface BestsellerResponse {
  storeId: number;
  id: number;
  productVariantId: number;
  sortOrder: number;
  productName: string;
  variantSku: string;
  variantSlug: string;
  price: number;
}

export interface BestsellerRequest {
  productVariantId: number;
  sortOrder: number;
}

export interface PriceImportResponse {
  updated: number;
  unchanged: number;
  activated: number;
  deactivated: number;
  stockUpdated: number;
}

export interface StoreResponse {
  id: number;
  name: string;
  code: string;
  domain: string;
}
