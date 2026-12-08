'use client';

import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

/**
 * Перетаскивание для упорядоченных списков админки: и для строк таблицы, и для сетки фото.
 * Цель перестановки выбирается по ближайшему центру элемента, поэтому направление (колонка
 * или сетка) роли не играет.
 *
 * Порядок во время перетаскивания держится локально и отдаётся наружу один раз на pointerup —
 * список не дёргается на каждом движении и не мигает, пока сервер отвечает.
 */
export function useDragOrder<T>(
  items: T[] | undefined,
  getId: (item: T) => number,
  onReorder: (ids: number[]) => void,
) {
  const [local, setLocal] = useState<{ serverKey: string; order: number[] } | null>(null);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const nodesRef = useRef(new Map<number, HTMLElement>());
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => () => cleanupRef.current?.(), []);

  const source = items ?? [];
  const serverIds = source.map(getId);
  const serverKey = serverIds.join(',');

  // Локальный порядок живёт ровно до следующего ответа сервера: пришли новые данные —
  // ключ разошёлся, и дальше показывается серверный порядок (он же и был отправлен).
  const order = local?.serverKey === serverKey ? local.order : null;

  const byId = new Map(source.map((item) => [getId(item), item]));
  const ordered = (order ?? serverIds).map((id) => byId.get(id)).filter((item): item is T => item !== undefined);

  function closestId(x: number, y: number): number | null {
    let bestId: number | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const [id, node] of nodesRef.current) {
      const rect = node.getBoundingClientRect();
      const dx = x - (rect.left + rect.width / 2);
      const dy = y - (rect.top + rect.height / 2);
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance) {
        bestDistance = distance;
        bestId = id;
      }
    }
    return bestId;
  }

  function handlePointerDown(id: number) {
    return (event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0 || !event.isPrimary || cleanupRef.current) return;
      event.preventDefault();

      const pointerId = event.pointerId;
      const initialOrder = order ?? serverIds;
      let currentOrder = initialOrder;
      setLocal({ serverKey, order: currentOrder });
      setDraggingId(id);

      function handleMove(moveEvent: PointerEvent) {
        if (moveEvent.pointerId !== pointerId) return;
        const targetId = closestId(moveEvent.clientX, moveEvent.clientY);
        if (targetId === null || targetId === id) return;

        const from = currentOrder.indexOf(id);
        const to = currentOrder.indexOf(targetId);
        if (from === -1 || to === -1) return;
        const next = [...currentOrder];
        next.splice(to, 0, ...next.splice(from, 1));
        currentOrder = next;
        setLocal({ serverKey, order: next });
      }

      function cleanup() {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
        window.removeEventListener('pointercancel', handleCancel);
        window.removeEventListener('blur', cancel);
        window.removeEventListener('keydown', handleKeyDown, true);
        cleanupRef.current = null;
      }

      function handleUp(upEvent: PointerEvent) {
        if (upEvent.pointerId !== pointerId) return;
        cleanup();
        setDraggingId(null);
        if (currentOrder.some((value, index) => value !== initialOrder[index])) {
          onReorder(currentOrder);
        }
      }

      function cancel() {
        cleanup();
        setDraggingId(null);
        setLocal(order ? { serverKey, order } : null);
      }

      function handleCancel(cancelEvent: PointerEvent) {
        if (cancelEvent.pointerId === pointerId) cancel();
      }

      function handleKeyDown(keyEvent: KeyboardEvent) {
        if (keyEvent.key !== 'Escape') return;
        keyEvent.preventDefault();
        cancel();
      }

      cleanupRef.current = cleanup;
      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', handleUp);
      window.addEventListener('pointercancel', handleCancel);
      window.addEventListener('blur', cancel);
      window.addEventListener('keydown', handleKeyDown, true);
    };
  }

  return {
    items: ordered,
    resetOrder: () => setLocal(null),
    draggingId,
    itemProps: (id: number) => ({
      ref: (node: HTMLElement | null) => {
        if (node) nodesRef.current.set(id, node);
        else nodesRef.current.delete(id);
      },
      'data-dragging': draggingId === id ? '' : undefined,
    }),
    handleProps: (id: number) => ({
      onPointerDown: handlePointerDown(id),
    }),
  };
}
