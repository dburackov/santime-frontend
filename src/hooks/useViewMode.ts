'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { parseViewMode, VIEW_MODE_COOKIE, VIEW_MODE_MAX_AGE, type ViewMode } from './viewMode';

export type { ViewMode };

const VIEW_MODE_CHANGE = 'santime-view-mode-change';

function readViewMode(): ViewMode {
  const cookie = document.cookie.split('; ').find((item) => item.startsWith(`${VIEW_MODE_COOKIE}=`));
  return parseViewMode(cookie?.slice(VIEW_MODE_COOKIE.length + 1));
}

function subscribeViewMode(onChange: () => void) {
  window.addEventListener(VIEW_MODE_CHANGE, onChange);
  return () => window.removeEventListener(VIEW_MODE_CHANGE, onChange);
}

export function useViewMode(initial: ViewMode) {
  // SSR и гидрация используют режим страницы; при клиентских переходах кука актуальнее предзагруженного RSC.
  const viewMode = useSyncExternalStore(subscribeViewMode, readViewMode, () => initial);

  const setViewMode = useCallback((mode: ViewMode) => {
    document.cookie = `${VIEW_MODE_COOKIE}=${mode}; path=/; max-age=${VIEW_MODE_MAX_AGE}; SameSite=Lax`;
    window.dispatchEvent(new Event(VIEW_MODE_CHANGE));
  }, []);

  return { viewMode, setViewMode };
}
