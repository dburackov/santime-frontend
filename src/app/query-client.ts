import { hashKey, QueryClient, type QueryKey } from '@tanstack/react-query';

export function storeQueryHash(store: string) {
  return (key: QueryKey) => hashKey([store, ...key]);
}

/**
 * Одноразовый QueryClient для серверного префетча. Именно одноразовый: общий
 * экземпляр на модуле расшарил бы кэш между запросами разных посетителей.
 */
export function createServerQueryClient(store: string) {
  return new QueryClient({ defaultOptions: { queries: { retry: 1, queryKeyHashFn: storeQueryHash(store) } } });
}
