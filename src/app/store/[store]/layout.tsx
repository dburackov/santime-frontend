import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@/index.css';
import { THEME_INIT_SCRIPT } from '@/theme/theme-script';
import { getSite, type StoreProps } from '@/config/siteInfo';
import { Providers } from '@/app/providers';

/**
 * Коды подтверждения прав в Google Search Console и Яндекс.Вебмастере. Секретами
 * не являются (всё равно уезжают в HTML), но живут в окружении, а не в коде:
 * локально и в превью-сборках их нет, и тогда meta не выводится вовсе — иначе
 * панели засчитали бы подтверждение не тому домену.
 */
const verification = {
  ...(process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : {}),
  ...(process.env.YANDEX_VERIFICATION ? { yandex: process.env.YANDEX_VERIFICATION } : {}),
};

export function generateStaticParams() {
  return [{ store: 'santime' }, { store: 'detenok' }];
}

export async function generateMetadata({ params }: StoreProps): Promise<Metadata> {
  const site = getSite((await params).store);
  return {
    metadataBase: new URL(site.url),
    title: { default: site.title, template: '%s – ' + site.name },
    icons: {
      icon: site.icon,
      apple: site.code === 'santime' ? { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' } : site.icon,
    },
    openGraph: { siteName: site.name, images: [site.image] },
    twitter: { card: 'summary_large_image' },
    ...(site.code === 'santime' && Object.keys(verification).length > 0 ? { verification } : {}),
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'light dark',
};

export default async function RootLayout({ children, params }: StoreProps & { children: ReactNode }) {
  const site = getSite((await params).store);
  return (
    // suppressHydrationWarning — data-theme проставляется скриптом ниже до
    // гидрации, поэтому атрибут на <html> заведомо расходится с серверной
    // разметкой. Подавление действует только на сам <html>, не на потомков.
    <html lang="ru" data-store={site.code} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <Providers site={site}>{children}</Providers>
      </body>
    </html>
  );
}
