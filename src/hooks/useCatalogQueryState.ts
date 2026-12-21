'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  SEARCH_TERM_PARAM,
  buildCatalogQuery,
  hasInvalidCatalogRange,
  parseCatalogParams,
  type CatalogQueryOptions,
} from './catalogQuery';
import { scrollToTop } from '@/utils/scrollToTop';
import type { CatalogFilterAttributeResponse } from '@/api/types';

const URL_CHANGE = 'santime-catalog-url-change';
const DEBOUNCE_MS = 400;

function href(pathname: string, search: string) {
  return search ? `${pathname}?${search}` : pathname;
}

function readLocation() {
  return href(window.location.pathname, new URLSearchParams(window.location.search).toString());
}

function subscribeLocation(onChange: () => void) {
  window.addEventListener('popstate', onChange);
  window.addEventListener(URL_CHANGE, onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(URL_CHANGE, onChange);
  };
}

interface Selection {
  location: string;
  draft: string;
  requested: string;
}

export function useRouteCatalogQueryState(
  categoryId: number | undefined,
  filters: CatalogFilterAttributeResponse[] | undefined,
  options: CatalogQueryOptions = {},
) {
  const pathname = usePathname() ?? '';
  const routeSearch = useSearchParams()?.toString() ?? '';
  return useCatalogQueryState(categoryId, filters, pathname, routeSearch, options);
}

export function useCatalogQueryState(
  categoryId: number | undefined,
  filters: CatalogFilterAttributeResponse[] | undefined,
  pathname: string,
  routeSearch: string,
  options: CatalogQueryOptions = {},
) {
  const location = useSyncExternalStore(
    subscribeLocation,
    readLocation,
    () => href(pathname, routeSearch),
  );
  const externalSearch = location.split('?').slice(1).join('?');
  const [selection, setSelection] = useState<Selection>({
    location,
    draft: externalSearch,
    requested: externalSearch,
  });

  if (selection.location !== location) {
    const ownCommit = selection.location.split('?')[0] === pathname && href(pathname, selection.requested) === location;
    setSelection(ownCommit
      ? { ...selection, location }
      : { location, draft: externalSearch, requested: externalSearch });
  }

  const searchParams = new URLSearchParams(selection.draft);
  const invalidRange = hasInvalidCatalogRange(searchParams, filters);
  const isPending = !invalidRange && selection.draft !== selection.requested;
  const parsed = parseCatalogParams(searchParams, filters, options);
  const query = buildCatalogQuery(categoryId, searchParams, filters, options);

  useEffect(() => {
    if (!isPending) return;
    const timer = window.setTimeout(() => {
      setSelection((current) => current === selection
        ? { ...current, requested: current.draft }
        : current);
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [selection, isPending]);

  useEffect(() => {
    const next = href(pathname, selection.requested);
    if (selection.location.split('?')[0] !== pathname || readLocation() !== selection.location || selection.location === next) return;
    window.history.replaceState(null, '', next);
    window.dispatchEvent(new Event(URL_CHANGE));
  }, [pathname, selection.location, selection.requested]);

  function updateParams(
    patch: Record<string, string | undefined> | ((params: URLSearchParams) => Record<string, string | undefined>),
    updateOptions: { resetPage?: boolean; debounce?: boolean } = {},
  ) {
    setSelection((current) => {
      const next = new URLSearchParams(current.draft);
      const changes = typeof patch === 'function' ? patch(next) : patch;
      for (const [key, value] of Object.entries(changes)) {
        if (value === undefined || value === '') next.delete(key);
        else next.set(key, value);
      }
      next.delete('inStock');
      if (updateOptions.resetPage !== false) next.delete('page');
      const draft = next.toString();
      if (draft === current.draft) return current;
      const defer = updateOptions.debounce || hasInvalidCatalogRange(next, filters);
      return { ...current, draft, requested: defer ? current.requested : draft };
    });
  }

  function flush() {
    setSelection((current) => {
      if (current.draft === current.requested || hasInvalidCatalogRange(new URLSearchParams(current.draft), filters)) return current;
      return { ...current, requested: current.draft };
    });
  }

  function resetAllFilters() {
    setSelection((current) => {
      const previous = new URLSearchParams(current.draft);
      const next = new URLSearchParams();
      const sort = previous.get('sort');
      const term = previous.get(SEARCH_TERM_PARAM);
      if (sort) next.set('sort', sort);
      if (options.readSearchTerm && term) next.set(SEARCH_TERM_PARAM, term);
      const draft = next.toString();
      return { ...current, draft, requested: draft };
    });
  }

  function setPage(nextPage: number) {
    updateParams({ page: nextPage > 0 ? String(nextPage + 1) : undefined }, { resetPage: false });
    scrollToTop();
  }

  const hasActiveFilters =
    Object.keys(parsed.attributeFilters).length > 0 ||
    Object.keys(parsed.attributeRangeFilters).length > 0 ||
    Boolean(searchParams.get('priceMin')) ||
    Boolean(searchParams.get('priceMax')) ||
    parsed.brandIds.length > 0 ||
    parsed.categoryIds.length > 0;

  return {
    ...parsed,
    query,
    searchParams,
    updateParams,
    resetAllFilters,
    setPage,
    flush,
    hasActiveFilters,
    isPending,
    invalidRange,
  };
}

export type CatalogQueryState = ReturnType<typeof useCatalogQueryState>;
