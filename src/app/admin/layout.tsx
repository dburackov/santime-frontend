import '@/index.css';
import { Providers } from '@/app/providers';
import { THEME_INIT_SCRIPT } from '@/theme/theme-script';
import { sites } from '@/config/siteInfo';
import type { ReactNode } from 'react';
import { AuthProvider } from '@/auth/AuthProvider';

export const metadata = {
  title: { default: sites.santime.title, template: '%s – Santime' },
  icons: { icon: sites.santime.icon },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} /></head>
      <body><Providers site={sites.santime}><AuthProvider>{children}</AuthProvider></Providers></body>
    </html>
  );
}
