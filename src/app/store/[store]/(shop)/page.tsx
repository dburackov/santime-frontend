import type { Metadata } from 'next';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getBestsellers, getKits, getProducts } from '@/api/catalog';
import { getPublicPromoCodes } from '@/api/promo';
import { createServerQueryClient } from '@/app/query-client';
import { PUBLIC_PROMO_CODES_QUERY_KEY } from '@/queries/promoQueryKeys';
import { BESTSELLERS_QUERY_KEY } from '@/queries/bestsellersQueryKeys';
import { KITS_QUERY_KEY } from '@/queries/kitsQueryKeys';
import { DISCOUNTS_QUERY } from '@/queries/discountsQuery';
import { buildHomeJsonLd } from '@/utils/websiteJsonLd';
import { getSite, type StoreProps } from '@/config/siteInfo';
import { HomePage } from '@/views/HomePage';

export const revalidate = 3600;

const DESCRIPTION =
  'Интернет-магазин сантехники в Минске с доставкой по всей Беларуси. Широкий выбор, отличные цены, гарантия на каждый товар.';

export async function generateMetadata({ params }: StoreProps): Promise<Metadata> {
  const site = getSite((await params).store);
  const description = site.code === 'detenok' ? 'Интернет-магазин детских, подростковых и взрослых велосипедов в Минске с доставкой по всей Беларуси.' : DESCRIPTION;
  return {
    description,
    alternates: { canonical: '/' },
    openGraph: {
      title: site.title,
      description,
      url: '/',
      siteName: site.name,
      locale: 'ru_BY',
      type: 'website',
      images: [site.image],
    },
  };
}

export default async function Page({ params }: StoreProps) {
  const { store } = await params;
  const queryClient = createServerQueryClient(store);

  await Promise.all([
    queryClient.prefetchQuery({
      queryKey: ['catalog-products', DISCOUNTS_QUERY],
      queryFn: () => getProducts(DISCOUNTS_QUERY, { store, revalidate }),
    }),
    queryClient.prefetchQuery({
      queryKey: BESTSELLERS_QUERY_KEY,
      queryFn: () => getBestsellers({ store, revalidate }),
    }),
    store === 'santime' && queryClient.prefetchQuery({
      queryKey: KITS_QUERY_KEY,
      queryFn: () => getKits({ store, revalidate }),
    }),
    queryClient.prefetchQuery({
      queryKey: PUBLIC_PROMO_CODES_QUERY_KEY,
      queryFn: () => getPublicPromoCodes({ store, revalidate }),
    }),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildHomeJsonLd(getSite(store))) }}
      />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <HomePage />
      </HydrationBoundary>
    </>
  );
}
