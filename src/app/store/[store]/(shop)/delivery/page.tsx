import type { Metadata } from 'next';
import { getSite, type StoreProps } from '@/config/siteInfo';
import { COURIER } from '@/config/delivery';
export { DeliveryPage as default } from '@/views/DeliveryPage';

const TITLE = 'Доставка';
const DESCRIPTION =
  `Условия и сроки доставки сантехники по Минску и Беларуси: зоны, стоимость, самовывоз. При заказе от ${COURIER.freeFrom} BYN доставка бесплатно.`;

export async function generateMetadata({ params }: StoreProps): Promise<Metadata> {
  const site = getSite((await params).store);
  const description = site.code === 'detenok' ? 'Условия, сроки и стоимость доставки велосипедов по Беларуси.' : DESCRIPTION;
  return {
    title: TITLE,
    description,
    alternates: { canonical: '/delivery' },
    openGraph: {
      title: TITLE,
      description,
      url: '/delivery',
      siteName: site.name,
      locale: 'ru_BY',
      type: 'website',
      images: [site.image],
    },
  };
}
