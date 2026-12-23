import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getDiscountedBrands, getProducts } from '@/api/catalog';
import { buildCatalogQuery, hasInvalidCatalogRange } from '@/hooks/catalogQuery';
import { DISCOUNTS_PAGE_OPTIONS, DISCOUNTED_BRANDS_QUERY_KEY } from '@/queries/discountsQuery';
import { createServerQueryClient } from '@/app/query-client';
import { VIEW_MODE_COOKIE, parseViewMode } from '@/hooks/viewMode';
import { getSite, type StoreProps } from '@/config/siteInfo';
import { DiscountsPage } from '@/views/DiscountsPage';

export const dynamic = 'force-dynamic';

type SearchParams = Record<string, string | string[] | undefined>;

const DESCRIPTION =
  'Сантехника со скидкой в Santime: смесители для умывальника, душа, ванны, кухни; кухонные мойки по сниженным ценам. Доставка по Минску и всей Беларуси.';

export async function generateMetadata({
  searchParams, params,
}: StoreProps & {
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const { store } = await params;
  const site = getSite(store);
  const hasFilters = Object.keys(await searchParams).some((key) => key !== 'page');

  return {
    title: store === 'detenok' ? 'Скидки на велосипеды' : 'Скидки на сантехнику',
    description: store === 'detenok' ? 'Велосипеды со скидкой в detenok.by.' : DESCRIPTION,
    alternates: { canonical: '/discounts' },
    openGraph: {
      title: store === 'detenok' ? 'Скидки на велосипеды' : 'Скидки на сантехнику',
      description: store === 'detenok' ? 'Велосипеды со скидкой в detenok.by.' : DESCRIPTION,
      url: '/discounts',
      siteName: site.name,
      locale: 'ru_BY',
      type: 'website',
      images: [site.image],
    },
    ...(hasFilters ? { robots: { index: false, follow: true } } : {}),
  };
}

function toURLSearchParams(input: SearchParams): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) {
    if (Array.isArray(value)) value.forEach((v) => params.append(key, v));
    else if (value !== undefined) params.set(key, value);
  }
  return params;
}

export default async function Page({ searchParams, params: route }: StoreProps & { searchParams: Promise<SearchParams> }) {
  const { store } = await route;
  const queryClient = createServerQueryClient(store);

  const catalogParams = toURLSearchParams(await searchParams);
  const query = buildCatalogQuery(undefined, catalogParams, [], DISCOUNTS_PAGE_OPTIONS);

  const viewMode = parseViewMode((await cookies()).get(VIEW_MODE_COOKIE)?.value);

  await Promise.all([
    !hasInvalidCatalogRange(catalogParams, []) && queryClient.prefetchQuery({
      queryKey: ['catalog-products', query],
      queryFn: () => getProducts(query, { store }),
    }),
    queryClient.prefetchQuery({
      queryKey: DISCOUNTED_BRANDS_QUERY_KEY,
      queryFn: () => getDiscountedBrands({ store }),
    }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <DiscountsPage initialViewMode={viewMode} />
    </HydrationBoundary>
  );
}
