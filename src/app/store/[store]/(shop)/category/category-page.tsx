import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getCategories, getCategoryBrands, getCategoryFilters, getProducts, type CatalogFetchOptions } from '@/api/catalog';
import { buildCatalogQuery, hasInvalidCatalogRange } from '@/hooks/catalogQuery';
import { buildBreadcrumbJsonLd } from '@/utils/productJsonLd';
import { buildCategoryPath } from '@/utils/categoryTree';
import { resolveCategoryMeta } from '@/utils/seo';
import { getSite } from '@/config/siteInfo';
import { createServerQueryClient } from '@/app/query-client';
import type { ViewMode } from '@/hooks/viewMode';
import { CategoryPage } from '@/views/CategoryPage';
import type { CategoryResponse } from '@/api/types';

export type SearchParams = Record<string, string | string[] | undefined>;

async function findCategory(
  slug: string,
  opts: CatalogFetchOptions,
): Promise<{ categories: CategoryResponse[]; category: CategoryResponse | undefined }> {
  // Эндпоинта «категория по слагу» у бэкенда нет, а полный список категорий всё
  // равно нужен для хлебных крошек — так что отдельный запрос ничего не сэкономил бы.
  const categories = await getCategories(opts);
  return { categories, category: categories.find((c) => c.slug === slug) };
}

/** searchParams приходят как объект, а разбор фильтров работает с URLSearchParams. */
export function toURLSearchParams(input: SearchParams): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) {
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else if (value !== undefined) params.set(key, value);
  }
  return params;
}

export async function getCategoryMetadata(
  slug: string,
  searchParams: URLSearchParams,
  opts: CatalogFetchOptions & { store: string },
): Promise<Metadata> {
  const { category } = await findCategory(slug, opts);
  if (!category) return { title: 'Категория не найдена' };

  const site = getSite(opts.store);
  const { title, description } = resolveCategoryMeta(category, site.name);
  const path = `/category/${category.slug}`;

  // Комбинаций фильтров бесконечно много, а контент у них почти одинаковый.
  // Пагинация — исключение: это разные товары, её оставляем индексируемой
  // (то же исключение продублировано в app/robots.ts).
  const hasFilters = Array.from(searchParams.keys()).some((key) => key !== 'page');

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: site.name,
      locale: 'ru_BY',
      type: 'website',
      images: [site.image],
    },
    ...(hasFilters ? { robots: { index: false, follow: true } } : {}),
  };
}

export async function renderCategoryPage(
  slug: string,
  catalogParams: URLSearchParams,
  viewMode: ViewMode,
  opts: CatalogFetchOptions & { store: string },
) {
  const { categories, category } = await findCategory(slug, opts);
  if (!category) notFound();

  const queryClient = createServerQueryClient(opts.store);
  queryClient.setQueryData(['categories'], categories);

  // Фильтры категории нужны прямо здесь: без них не разобрать атрибутные
  // параметры из URL, а значит не собрать тот же объект запроса, что построит
  // клиент. Заодно они и бренды уезжают в кэш — CategoryPage получит их
  // из гидрации, без второго похода в сеть.
  const brandsQuery = {
    queryKey: ['brands', category.id],
    queryFn: () => getCategoryBrands(category.id, opts),
  };
  const [filters] = await Promise.all([
    queryClient.fetchQuery({
      queryKey: ['category-filters', category.id],
      queryFn: () => getCategoryFilters(category.id, opts),
    }),
    opts.revalidate === undefined
      ? queryClient.prefetchQuery(brandsQuery)
      : queryClient.fetchQuery(brandsQuery),
  ]);

  const query = buildCatalogQuery(category.id, catalogParams, filters);

  if (!hasInvalidCatalogRange(catalogParams, filters)) {
    const productsQuery = {
      queryKey: ['catalog-products', query],
      queryFn: () => getProducts(query, opts),
    };
    if (opts.revalidate === undefined) {
      await queryClient.prefetchQuery(productsQuery);
    } else {
      await queryClient.fetchQuery(productsQuery);
    }
  }

  const crumbs = buildBreadcrumbJsonLd(getSite(opts.store), [
    { name: 'Главная', path: '/' },
    { name: 'Каталог', path: '/catalog' },
    ...buildCategoryPath(categories, category.id).map((c) => ({
      name: c.name,
      path: `/category/${c.slug}`,
    })),
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <CategoryPage slug={slug} initialSearch={catalogParams.toString()} initialViewMode={viewMode} />
      </HydrationBoundary>
    </>
  );
}
