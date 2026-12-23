import { cookies } from 'next/headers';
import { VIEW_MODE_COOKIE, parseViewMode } from '@/hooks/viewMode';
import { getCategoryMetadata, renderCategoryPage, toURLSearchParams, type SearchParams } from '../category-page';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ store: string; slug: string }>;
  searchParams: Promise<SearchParams>;
};

export async function generateMetadata({ params, searchParams }: PageProps) {
  const { store, slug } = await params;
  return getCategoryMetadata(slug, toURLSearchParams(await searchParams), { store });
}

export default async function Page({ params, searchParams }: PageProps) {
  const { store, slug } = await params;
  const viewMode = parseViewMode((await cookies()).get(VIEW_MODE_COOKIE)?.value);
  return renderCategoryPage(slug, toURLSearchParams(await searchParams), viewMode, { store });
}
