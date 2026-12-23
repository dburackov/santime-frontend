import { notFound } from 'next/navigation';
import { getCategoryMetadata, renderCategoryPage } from '../../category-page';

export const revalidate = 600;

export function generateStaticParams() {
  return [];
}

type PageProps = { params: Promise<{ store: string; slug: string; view: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { store, slug } = await params;
  return getCategoryMetadata(slug, new URLSearchParams(), { store, revalidate });
}

export default async function Page({ params }: PageProps) {
  const { store, slug, view } = await params;
  if (view !== 'grid' && view !== 'list') notFound();
  return renderCategoryPage(slug, new URLSearchParams(), view, { store, revalidate });
}
