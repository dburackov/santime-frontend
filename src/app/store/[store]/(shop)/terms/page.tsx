import type { Metadata } from 'next';
import { getSite, type StoreProps } from '@/config/siteInfo';
export { TermsPage as default } from '@/views/TermsPage';

const TITLE = 'Пользовательское соглашение';
const DESCRIPTION =
  'Правила продажи товаров и условия предоставления услуг santime.by: заказ, оплата, доставка, возврат и обмен.';

export async function generateMetadata({ params }: StoreProps): Promise<Metadata> {
  const site = getSite((await params).store);
  const description = site.code === 'detenok' ? DESCRIPTION.replace('santime.by', site.domain) : DESCRIPTION;
  return {
    title: TITLE,
    description,
    alternates: { canonical: '/terms' },
    openGraph: {
      title: TITLE,
      description,
      url: '/terms',
      siteName: site.name,
      locale: 'ru_BY',
      type: 'website',
      images: [site.image],
    },
  };
}
