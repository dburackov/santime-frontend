'use client';

import { useCatalogProducts } from './useCatalogProducts';
import { PAGE_SIZE } from '@/hooks/catalogQuery';
import type { CatalogQueryState } from '@/hooks/useCatalogQueryState';

export function useCatalogResults(state: CatalogQueryState, enabled = true) {
  const result = useCatalogProducts(state.query, enabled && !state.invalidRange && !state.isPending);
  const page = state.invalidRange
    ? { content: [], totalElements: 0, totalPages: 0, page: 0, size: state.query.size ?? PAGE_SIZE }
    : result.data;
  return {
    page,
    isUpdating: !state.invalidRange && (state.isPending || result.isFetching),
    isError: !state.invalidRange && !state.isPending && result.isError,
    refetch: result.refetch,
  };
}
