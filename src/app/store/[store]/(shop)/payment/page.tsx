import type { Metadata } from 'next';
import { getSite, type StoreProps } from '@/config/siteInfo';
export { PaymentPage as default } from '@/views/PaymentPage';

const TITLE = 'Оплата';
const DESCRIPTION =
  'Способы оплаты в интернет-магазине Santime: наличными, картой и через систему E-POS.';

export async function generateMetadata({ params }: StoreProps): Promise<Metadata> {
  const site = getSite((await params).store);
  const description = site.code === 'detenok' ? 'Способы оплаты велосипедов в магазине detenok.by.' : DESCRIPTION;
  return {
    title: TITLE,
    description,
    alternates: { canonical: '/payment' },
    openGraph: {
      title: TITLE,
      description,
      url: '/payment',
      siteName: site.name,
      locale: 'ru_BY',
      type: 'website',
      images: [site.image],
    },
  };
}
