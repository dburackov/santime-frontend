import type { Metadata } from 'next';
import { getSite, type StoreProps } from '@/config/siteInfo';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { getCategories } from '@/api/catalog';
import { createServerQueryClient } from '@/app/query-client';
import { CatalogPage } from '@/views/CatalogPage';

export const revalidate = 3600;

const TITLE = 'Каталог';
const DESCRIPTION =
  'Полный каталог сантехники Santime по категориям с гарантией и доставкой по Минске и всей Беларуси.';

export async function generateMetadata({ params }: StoreProps): Promise<Metadata> {
  const site = getSite((await params).store);
  const description = site.code === 'detenok' ? 'Каталог велосипедов для всей семьи с доставкой по Беларуси.' : DESCRIPTION;
  return {
    title: TITLE,
    description,
    alternates: { canonical: '/catalog' },
    openGraph: {
      title: TITLE,
      description,
      url: '/catalog',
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

  await queryClient.prefetchQuery({
    queryKey: ['categories'],
    queryFn: () => getCategories({ store, revalidate }),
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <CatalogPage />
    </HydrationBoundary>
  );
}
