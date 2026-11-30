'use client';

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteOrder, getOrder, listOrders, updateOrder, updateOrderStatus } from '@/api/admin';
import type { ListOrdersParams } from '@/api/admin';
import type { AdminOrderUpdateRequest, OrderResponse, OrderStatus } from '@/api/types';

const ORDER_LIST_KEY = ['admin-orders'] as const;
const ORDER_PAGE_SIZE = 20;

function orderKey(id: number) {
  return ['admin-order', id] as const;
}

export function useAdminOrder(id: number) {
  return useQuery({
    queryKey: orderKey(id),
    queryFn: () => getOrder(id),
  });
}

export function useAdminOrderList(filters: ListOrdersParams, enabled: boolean) {
  return useQuery({
    queryKey: [...ORDER_LIST_KEY, 'list', filters],
    queryFn: () => listOrders({ ...filters, includeItems: false, size: ORDER_PAGE_SIZE, sort: 'createdAt,desc' }),
    enabled,
  });
}

export function useAdminOrderColumn(filters: ListOrdersParams, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: [...ORDER_LIST_KEY, 'column', filters],
    queryFn: ({ pageParam }) => listOrders({
      ...filters, includeItems: false, page: pageParam, size: ORDER_PAGE_SIZE, sort: 'createdAt,asc',
    }),
    initialPageParam: 0,
    getNextPageParam: ({ page, totalPages }) => page + 1 < totalPages ? page + 1 : undefined,
    enabled,
  });
}

export function useMoveAdminOrder(onSuccess: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ order, status }: { order: OrderResponse; status: OrderStatus }) =>
      updateOrderStatus(order.id, order.status, status),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKey(order.id), order);
      onSuccess();
    },
    onError: (_, { order }) => queryClient.invalidateQueries({ queryKey: orderKey(order.id) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ORDER_LIST_KEY }),
  });
}

export function useSaveAdminOrder(id: number, onSuccess: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminOrderUpdateRequest) => updateOrder(id, body),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKey(id), order);
      void queryClient.invalidateQueries({ queryKey: ORDER_LIST_KEY });
      onSuccess();
    },
  });
}

export function useDeleteAdminOrder(id: number, onSuccess: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteOrder(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ORDER_LIST_KEY });
      onSuccess();
    },
  });
}
