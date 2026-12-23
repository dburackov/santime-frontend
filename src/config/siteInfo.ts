export const sites = {
  santime: {
    code: 'santime',
    domain: 'santime.by',
    name: 'Santime',
    url: process.env.NEXT_PUBLIC_SITE_URL || (process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : 'https://santime.by'),
    title: 'Santime – интернет-магазин сантехники',
    image: '/opengraph-image.png',
    icon: '/favicon.svg',
  },
  detenok: {
    code: 'detenok',
    domain: 'detenok.by',
    name: 'detenok.by',
    url: 'https://detenok.by',
    title: 'detenok.by – интернет-магазин велосипедов',
    image: '/detenok.png',
    icon: '/detenok.svg',
  },
} as const;

export type Site = typeof sites[keyof typeof sites];
export type StoreProps = { params: Promise<{ store: string }> };

export function getSite(store: string) {
  if (store === 'santime' || store === 'detenok') return sites[store];
  throw new Error('Неизвестный магазин');
}

export const SITE_PHONES = [
  { display: '+375 (25) 787-87-87', href: 'tel:+375257878787' },
  { display: '+375 (44) 597-97-97', href: 'tel:+375445979797' },
];

export const SITE_EMAIL = { display: 'info@santime.by', href: 'mailto:info@santime.by' };

export const SITE_HOURS = { label: 'Работаем Пн-Сб', value: '09:00 – 21:00' };

export const SITE_LEGAL = [
  'ИП Бураков Игорь Валентинович, УНП 400542389.',
  'Св-во ИП № 0083472 выдано Светлогорским РИК 25.09.2009.',
  'Гомельская обл., г. Светлогорск, м-н Молодежный, 50-113.',
  'Торговый реестр № 781425 от 13.07.2026, БелГИЭ 216425 от 12.06.2026.',
];

export const NAV_LINKS = [
  { to: '/', label: 'Главная' },
  { to: '/catalog', label: 'Каталог' },
  { to: '/delivery', label: 'Доставка' },
  { to: '/payment', label: 'Оплата' },
];
