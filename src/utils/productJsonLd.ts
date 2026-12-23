import type { Site } from '@/config/siteInfo';
import { formatPriceMachine } from '@/utils/price';
import { buildCategoryPath } from '@/utils/categoryTree';
import type { CategoryResponse, VariantDetailResponse } from '@/api/types';

type JsonLd = Record<string, unknown>;

/** schema.org/Product для карточки товара. */
export function buildProductJsonLd(site: Site, variant: VariantDetailResponse, description: string): JsonLd {
  const url = `${site.url}/product/${variant.variantSlug}`;
  // Первое изображение — главное: бэкенд отдаёт сначала фото варианта, затем
  // общие фото товара. zoom — готовый вариант 1200px.
  const heroZoom = variant.images?.[0]?.zoom;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': url,
    name: variant.name,
    description,
    sku: variant.sku,
    url,
    ...(heroZoom ? { image: [new URL(heroZoom, site.url).href] } : {}),
    ...(variant.brandName ? { brand: { '@type': 'Brand', name: variant.brandName } } : {}),
    offers: {
      '@type': 'Offer',
      url,
      // Не formatPrice: здесь нужен машинный формат с точкой. String(price)
      // тоже не годится — он отдавал бы «159» там, где на странице «159,00».
      price: formatPriceMachine(variant.price),
      priceCurrency: 'BYN',
      availability:
        variant.stockQuantity > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };
}

export interface Crumb {
  name: string;
  path: string;
}

export function buildBreadcrumbJsonLd(site: Site, crumbs: Crumb[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: `${site.url}${crumb.path}`,
    })),
  };
}

export function buildProductCrumbs(
  variant: VariantDetailResponse,
  categories: CategoryResponse[] | undefined,
): Crumb[] {
  const path = categories ? buildCategoryPath(categories, variant.categoryId) : [];
  return [
    { name: 'Главная', path: '/' },
    { name: 'Каталог', path: '/catalog' },
    ...path.map((category) => ({ name: category.name, path: `/category/${category.slug}` })),
    { name: variant.name, path: `/product/${variant.variantSlug}` },
  ];
}
