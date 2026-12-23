import type { Site } from '@/config/siteInfo';
import { buildOrganizationJsonLd } from './organizationJsonLd';

/**
 * schema.org/WebSite для главной. publisher ссылается на @id организации, а не
 * дублирует её данные, — поэтому обе сущности отдаются одним @graph.
 *
 * potentialAction/SearchAction намеренно нет, хотя страница результатов теперь есть:
 * /search?q= отдаётся под noindex и закрыта `Disallow: /*?*` в robots.ts, так что шаблон
 * рекламировал бы краулеру цель, которую ему же запрещено скачивать.
 */
export function buildWebSiteJsonLd(site: Site): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': `${site.url}/#website`,
    name: site.name,
    url: site.url,
    inLanguage: 'ru-BY',
    publisher: { '@id': `${site.url}/#organization` },
  };
}

/** Обе сущности главной одним документом — @context задаётся здесь, на верхнем уровне. */
export function buildHomeJsonLd(site: Site): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [buildOrganizationJsonLd(site), buildWebSiteJsonLd(site)],
  };
}
