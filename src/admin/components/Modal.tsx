'use client';

import { useEffect, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './Modal.css';
import { CloseIcon } from '@/components/ui/icons';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  headerAction?: ReactNode;
  footer?: ReactNode;
  /** wide — для форм в две колонки, чтобы не скроллить длинный список полей. */
  size?: 'default' | 'wide' | 'full';
  placement?: 'center' | 'right' | 'adjacent';
  portal?: boolean;
}

export function Modal({ open, onClose, title, children, headerAction, footer, size = 'default', placement = 'center', portal = false }: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      if (dialogs.item(dialogs.length - 1) === dialogRef.current) onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  // Фокусируем сам контейнер, а не первое поле: скринридер прочитает заголовок,
  // а на мобильном не выскочит клавиатура. Тот же приём, что в ProductLightbox,
  // но с guard'ом на open — Modal остаётся в дереве и закрытым.
  useEffect(() => {
    if (!open) return;
    // В StrictMode эффекты идут монтирование → cleanup → монтирование, и на втором
    // проходе activeElement — уже сам диалог. Проверка вложенности не даёт перетереть
    // настоящий триггер.
    const previous = document.activeElement as HTMLElement | null;
    if (previous && !dialogRef.current?.contains(previous)) {
      restoreRef.current = previous;
    }
    dialogRef.current?.focus();

    return () => {
      const target = restoreRef.current;
      if (target && document.contains(target)) target.focus();
    };
  }, [open]);

  // Ловушка Tab: без неё фокус уходит на невидимый контент под оверлеем, а браузер
  // доскролливает каждый такой элемент в видимую область.
  function handleTrapKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Tab' || !dialogRef.current) return;
    // Панель SearchableSelect с портала живёт вне диалога, но её события всплывают
    // сюда по React-дереву. Пока фокус там, ловушка не вмешивается.
    if (document.activeElement?.closest('.admin-modal__dialog') !== dialogRef.current) return;
    const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
      'button, input, select, textarea, [href], [tabindex]',
    )).filter((element) => element.tabIndex >= 0 && !element.matches(':disabled') &&
      !element.closest('[inert]') && element.getClientRects().length > 0);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  if (!open) return null;

  const dialog = (
    <div className={`admin-modal${placement === 'center' ? '' : ` admin-modal--${placement}`}`}>
      <div className="admin-modal__backdrop" onClick={onClose} />
      <div
        ref={dialogRef}
        className={`admin-modal__dialog${size === 'default' ? '' : ` admin-modal__dialog--${size}`}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={handleTrapKeyDown}
      >
        <div className="admin-modal__header">
          <h2>{title}</h2>
          {headerAction && <div className="admin-modal__header-action">{headerAction}</div>}
          <button
            type="button"
            className="admin-modal__close touch-target"
            onClick={onClose}
            aria-label="Закрыть"
          >
            <CloseIcon width={18} height={18} />
          </button>
        </div>
        <div className="admin-modal__body">{children}</div>
        {footer && <div className="admin-modal__footer">{footer}</div>}
      </div>
    </div>
  );

  return portal || placement === 'adjacent' ? createPortal(dialog, document.body) : dialog;
}
