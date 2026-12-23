'use client';

import { useSite } from '@/app/providers';
import { useId } from 'react';
import type { RefObject } from 'react';
import Link from 'next/link';
import { ArrowRightIcon, CheckIcon, ClockIcon, CloseIcon, HeadsetIcon, PhoneIcon, ShieldIcon } from '@/components/ui/icons';
import { SITE_EMAIL, SITE_HOURS, SITE_PHONES } from '@/config/siteInfo';
import './HomeTrustDialog.css';

interface HomeTrustDialogProps {
  kind: 'warranty' | 'support';
  dialogRef: RefObject<HTMLDialogElement | null>;
}

export function HomeTrustDialog({ kind, dialogRef }: HomeTrustDialogProps) {
  const site = useSite();
  const titleId = useId();
  const warranty = kind === 'warranty';
  const Icon = warranty ? ShieldIcon : HeadsetIcon;

  return (
    <dialog
      ref={dialogRef}
      className="home-trust-dialog"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <div className="home-trust-dialog__content">
        <button
          type="button"
          className="home-trust-dialog__close touch-target"
          aria-label="Закрыть"
          onClick={() => dialogRef.current?.close()}
        >
          <CloseIcon width={20} height={20} />
        </button>

        <span className="home-trust-dialog__icon" aria-hidden="true">
          <Icon width={28} height={28} />
        </span>
        <h2 id={titleId}>{warranty ? 'Гарантия на товары' : 'Мы на связи'}</h2>

        {warranty ? (
          <>
            <p className="home-trust-dialog__lead">
              На товары нашего каталога действует гарантия. Мы поможем разобраться с вопросами гарантийного обслуживания.
            </p>
            <ul className="home-trust-dialog__benefits">
              <li>
                <CheckIcon width={20} height={20} aria-hidden="true" />
                <div>
                  <strong>Срок гарантии</strong>
                  <p>Зависит от товара. Его можно уточнить в характеристиках товара или у наших консультантов.</p>
                </div>
              </li>
              <li>
                <CheckIcon width={20} height={20} aria-hidden="true" />
                <div>
                  <strong>Помощь после покупки</strong>
                  <p>Если обнаружили недостаток, свяжитесь с нами.</p>
                </div>
              </li>
            </ul>
            <a className="btn btn--primary btn--md home-trust-dialog__action" href={SITE_PHONES[0].href}>
              <PhoneIcon width={18} height={18} />
              {SITE_PHONES[0].display}
            </a>
            <Link href="/terms" className="home-trust-dialog__terms">
              Условия гарантии и возврата
              <ArrowRightIcon width={16} height={16} />
            </Link>
          </>
        ) : (
          <>
            <p className="home-trust-dialog__lead">
              Поможем подобрать {site.code === 'detenok' ? 'велосипед' : 'сантехнику'}, уточнить характеристики товара и ответим на вопросы о заказе.
            </p>
            <div className="home-trust-dialog__contacts">
              <div className="home-trust-dialog__contact">
                <span>Позвоните нам</span>
                {SITE_PHONES.map((phone) => (
                  <a key={phone.href} href={phone.href}>{phone.display}</a>
                ))}
              </div>
              <div className="home-trust-dialog__contact">
                <span>Напишите нам</span>
                <a href={SITE_EMAIL.href}>{SITE_EMAIL.display}</a>
              </div>
            </div>
            <p className="home-trust-dialog__hours">
              <ClockIcon width={18} height={18} aria-hidden="true" />
              {SITE_HOURS.label}, {SITE_HOURS.value}
            </p>
          </>
        )}
      </div>
    </dialog>
  );
}
