import type { Metadata } from 'next';
import { getSite, type StoreProps } from '@/config/siteInfo';
export { PrivacyPage as default } from '@/views/PrivacyPage';

const TITLE = 'Политика обработки персональных данных';
const DESCRIPTION =
  'Какие персональные данные собирает santime.by, зачем и на каком основании их обрабатывает, кому передаёт, сколько хранит и как отозвать согласие.';

export async function generateMetadata({ params }: StoreProps): Promise<Metadata> {
  const site = getSite((await params).store);
  const description = site.code === 'detenok' ? DESCRIPTION.replace('santime.by', site.domain) : DESCRIPTION;
  return {
    title: TITLE,
    description,
    alternates: { canonical: '/privacy' },
    openGraph: {
      title: TITLE,
      description,
      url: '/privacy',
      siteName: site.name,
      locale: 'ru_BY',
      type: 'website',
      images: [site.image],
    },
  };
}
