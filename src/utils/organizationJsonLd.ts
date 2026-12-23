import type { Site } from '@/config/siteInfo';
import { SITE_PHONES } from '@/config/siteInfo';

/**
 * schema.org/Organization для главной. Логотип — favicon.svg: растрового
 * логотипа в проекте нет, а Google для расширенных сниппетов предпочитает
 * растр, так что при появлении PNG сюда стоит подставить его.
 *
 * Без @context: сущность отдаётся внутри @graph, где контекст задан на верхнем
 * уровне (см. homeJsonLd).
 */
export function buildOrganizationJsonLd(site: Site): Record<string, unknown> {
  return {
    '@type': 'Organization',
    '@id': `${site.url}/#organization`,
    name: site.name,
    url: site.url,
    logo: `${site.url}${site.icon}`,
    telephone: SITE_PHONES.map((phone) => phone.display),
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'BY',
    },
  };
}
