'use client';

import { useSite } from '@/app/providers';
import Link from 'next/link';
import { useRef } from 'react';
import './HomePage.css';
import { useCategories } from '@/queries/useCategories';
import { useCatalogProducts } from '@/queries/useCatalogProducts';
import { useBestsellers } from '@/queries/useBestsellers';
import { DISCOUNTS_QUERY } from '@/queries/discountsQuery';
import { STOREFRONT_BLOCK_SIZE } from '@/hooks/catalogQuery';
import { ErrorState } from '@/components/ui/ErrorState';
import { ProductCard } from '@/components/product/ProductCard';
import { CategoryTile } from '@/components/catalog/CategoryTile';
import { PromoSlider } from '@/components/layout/PromoSlider';
import { HeroKits } from '@/components/home/HeroKits';
import { HomeTrustDialog } from '@/components/home/HomeTrustDialog';
import { ArrowRightIcon, CardIcon, CheckIcon, ChevronRightIcon, HeadsetIcon, ShieldIcon, TruckIcon } from '@/components/ui/icons';

const TRUST_ITEMS = [
  { icon: TruckIcon, title: 'Быстрая доставка', description: 'По Минску и всей Беларуси', to: '/delivery' },
  { icon: ShieldIcon, title: 'Гарантия', description: 'На все товары каталога', dialog: 'warranty' },
  { icon: CardIcon, title: 'Удобная оплата', description: 'Наличными, картой или E-POS', to: '/payment' },
  { icon: HeadsetIcon, title: 'Поддержка', description: 'Проконсультируем перед покупкой', dialog: 'support' },
] as const;

export function HomePage() {
  const site = useSite();
  const warrantyDialog = useRef<HTMLDialogElement>(null);
  const supportDialog = useRef<HTMLDialogElement>(null);
  const { data: categories, isError, refetch } = useCategories();
  const {
    data: discountsPage,
    isError: discountsError,
    refetch: refetchDiscounts,
  } = useCatalogProducts(DISCOUNTS_QUERY);
  const { data: hits, isError: hitsError, refetch: refetchHits } = useBestsellers();

  const discounts = discountsPage?.content ?? [];
  // На главной плитки — витрина, а не полный список: он живёт в /catalog.
  // Только родительские: вложенность раскрывается там же, в каталоге.
  const shownCategories = categories
    ?.filter((c) => c.parentCategoryId == null)
    .slice(0, STOREFRONT_BLOCK_SIZE);

  return (
    <div>
      {site.code === 'detenok' ? (
        <section className="bike-hero">
          <div className="bike-hero__media" aria-hidden="true" />
          <div className="container bike-hero__inner">
            <h1 className="bike-hero__title">Велосипеды для всей семьи</h1>
            <p className="bike-hero__subtitle">Детские, подростковые и взрослые модели</p>
            <Link href="/catalog" className="btn btn--gold btn--md hero__cta">
              Смотреть каталог <ArrowRightIcon width={18} height={18} />
            </Link>
          </div>
        </section>
      ) : (
        <section className="hero">
          <div className="container hero__content">
            <div className="hero__intro">
              <h1 className="hero__title">
                Сантехника, которой можно <span className="hero__title-accent">доверять</span>
              </h1>

              <p className="hero__subtitle">
                Интернет-магазин сантехники в Минске с доставкой по всей Беларуси.
              </p>

              <ul className="hero__benefits">
                {['Широкий выбор', 'Отличные цены', 'Гарантия на каждый товар'].map((benefit) => (
                  <li key={benefit}>
                    <CheckIcon width={16} height={16} aria-hidden="true" />
                    {benefit}
                  </li>
                ))}
              </ul>

              <Link href="/catalog" className="btn btn--gold btn--md hero__cta">
                Смотреть каталог
                <ArrowRightIcon width={16} height={16} />
              </Link>
            </div>

            <div className="hero__media">
              <HeroKits />
            </div>
          </div>
        </section>
      )}

      <PromoSlider />

      <section className="container home-categories" id="categories">
        <div className="home-section-head">
          <h2 className="home-section-head__title">Категории</h2>
          <Link href="/catalog" className="home-section-head__link">
            Весь каталог
            <ArrowRightIcon width={14} height={14} />
          </Link>
        </div>

        {isError && <ErrorState description="Не удалось загрузить категории." onRetry={refetch} />}

        {shownCategories && (
          <div className="category-grid">
            {shownCategories.map((category) => (
              <CategoryTile key={category.id} category={category} />
            ))}
          </div>
        )}
      </section>

      {(discounts.length > 0 || discountsError) && (
        <section className="home-section home-section--discounts">
          <div className="container home-section__inner">
            <div className="home-section-head">
              <h2 className="home-section-head__title">Скидки</h2>
              <Link href="/discounts" className="home-section-head__link">
                Все скидки
                <ArrowRightIcon width={14} height={14} />
              </Link>
            </div>

            {discountsError ? (
              <ErrorState description="Не удалось загрузить скидки." onRetry={refetchDiscounts} />
            ) : (
              <div className="home-section__grid">
                {discounts.map((variant) => (
                  <ProductCard featured key={variant.variantId} variant={variant} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {((hits && hits.length > 0) || hitsError) && (
        <section className="home-section">
          <div className="container home-section__inner">
            <div className="home-section-head">
              <h2 className="home-section-head__title">Хиты продаж</h2>
              <Link href="/catalog" className="home-section-head__link">
                Все товары
                <ArrowRightIcon width={14} height={14} />
              </Link>
            </div>

            {hitsError ? (
              <ErrorState description="Не удалось загрузить хиты продаж." onRetry={refetchHits} />
            ) : (
              <div className="home-section__grid">
                {(hits ?? []).map((variant) => (
                  <ProductCard featured key={variant.variantId} variant={variant} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <section className="home-about" aria-labelledby="about-title">
        <div className="container home-about__inner">
          <div className="home-about__intro">
            <h2 className="home-section-head__title" id="about-title">О магазине</h2>
            {site.code === 'detenok' ? (
              <p>У нас можно подобрать велосипед для ребёнка, подростка или взрослого. Поможем сравнить модели и выбрать размер по росту.</p>
            ) : (
              <>
                <p>
                  Santime — интернет-магазин сантехники в Минске. У нас широкий выбор смесителей,
                  кухонных моек и готовых комплектов для ванной. При подборе ассортимента мы уделяем
                  особое внимание качеству материалов и надёжности изделий. На каждый товар действует гарантия.
                </p>
                <p>
                  Подберём сантехнику с учётом ваших пожеланий и бюджета. Поможем сравнить модели,
                  сверить размеры и разобраться, что входит в комплект и что ещё понадобится для установки.
                </p>
              </>
            )}
          </div>

          <div className="home-trust">
            {TRUST_ITEMS.map((item) => {
              const Icon = item.icon;
              const content = (
                <>
                  <span className="home-trust__icon">
                    <Icon width={22} height={22} />
                  </span>
                  <span className="home-trust__title">{item.title}</span>
                  <span className="home-trust__description">{item.description}</span>
                  <ChevronRightIcon className="home-trust__arrow" width={16} height={16} aria-hidden="true" />
                </>
              );
              return 'to' in item ? (
                <Link key={item.title} href={item.to} className="home-trust__item">
                  {content}
                </Link>
              ) : (
                <button
                  key={item.title}
                  type="button"
                  className="home-trust__item"
                  aria-haspopup="dialog"
                  onClick={() => (item.dialog === 'warranty' ? warrantyDialog : supportDialog).current?.showModal()}
                >
                  {content}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <HomeTrustDialog kind="warranty" dialogRef={warrantyDialog} />
      <HomeTrustDialog kind="support" dialogRef={supportDialog} />
    </div>
  );
}
