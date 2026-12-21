'use client';

import { useQuery } from '@tanstack/react-query';
import { getDiscountedBrands } from '@/api/catalog';

import { DISCOUNTED_BRANDS_QUERY_KEY } from './discountsQuery';
import { REFERENCE_STALE_TIME } from './staleTimes';

export function useDiscountedBrands() {
  return useQuery({
    queryKey: DISCOUNTED_BRANDS_QUERY_KEY,
    queryFn: () => getDiscountedBrands(),
    staleTime: REFERENCE_STALE_TIME,
  });
}
