import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';

export type PhotoSection = 'variant' | 'group';
export type PhotoLocation = { section: PhotoSection; imageId: number };
export type PhotoDrop = { section: PhotoSection; beforeImageId: number | null };

type Drag = {
  source: PhotoLocation;
  origin: PhotoDrop;
  target: PhotoDrop | null;
  active: boolean;
  needsMeasure: boolean;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  originGridHeight: number;
  scrollArea: HTMLElement | null;
};

type DragPreview = Pick<Drag, 'source' | 'origin' | 'target' | 'width' | 'height' | 'originGridHeight'> & {
  translate: string;
};

function nextPhotoId(card: Element): number | null {
  for (let next = card.nextElementSibling; next; next = next.nextElementSibling) {
    if (next instanceof HTMLElement && next.dataset.photoId !== undefined) return Number(next.dataset.photoId);
  }
  return null;
}

function findDrop(drag: Drag): PhotoDrop | null {
  const { x, y, source, target, origin } = drag;
  const grid = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-photo-section]');
  if (!grid) return null;
  const section = grid.dataset.photoSection as PhotoSection;
  const bounds = grid.getBoundingClientRect();
  const localX = x - bounds.left;
  const localY = y - bounds.top;
  const slots = Array.from(grid.children).filter(
    (node): node is HTMLElement => node instanceof HTMLElement && node.matches('[data-photo-id], [data-photo-placeholder]'),
  );
  const hit = slots.find((slot) =>
    localX >= slot.offsetLeft && localX <= slot.offsetLeft + slot.offsetWidth &&
    localY >= slot.offsetTop && localY <= slot.offsetTop + slot.offsetHeight,
  );
  const placeholder = slots.find((item) => item.dataset.photoPlaceholder !== undefined);
  const last = slots.at(-1);
  if (!hit) {
    if (!last || localY > last.offsetTop + last.offsetHeight ||
        (localY >= last.offsetTop && localX > last.offsetLeft + last.offsetWidth)) {
      return { section, beforeImageId: null };
    }
    return target?.section === section ? target : null;
  }

  if (hit === placeholder || Number(hit.dataset.photoId) === source.imageId) return target ?? origin;
  const after = placeholder
    ? slots.indexOf(hit) > slots.indexOf(placeholder)
    : localX > hit.offsetLeft + hit.offsetWidth / 2;
  return { section, beforeImageId: after ? nextPhotoId(hit) : Number(hit.dataset.photoId) };
}

function previewPosition(drag: Drag) {
  return `${drag.x - drag.offsetX}px ${drag.y - drag.offsetY}px`;
}

export function useProductImageDrag(
  resolveDrop: (source: PhotoLocation, target: PhotoDrop) => PhotoDrop | null,
  onDrop: (source: PhotoLocation, target: PhotoDrop) => void,
) {
  const root = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<Drag | null>(null);
  const frame = useRef(0);
  const [preview, setPreview] = useState<DragPreview | null>(null);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function update(drag: Drag, initial = false) {
    const hit = findDrop(drag);
    const target = hit ? resolveDrop(drag.source, hit) : null;
    const slotChanged = target?.section !== drag.target?.section ||
      target?.beforeImageId !== drag.target?.beforeImageId;
    drag.target = target;
    drag.needsMeasure = false;
    const translate = previewPosition(drag);
    if (initial || slotChanged) {
      const { source, origin, width, height, originGridHeight } = drag;
      setPreview({ source, origin, target, width, height, originGridHeight, translate });
    }
    if (previewRef.current) previewRef.current.style.translate = translate;
  }

  function tick() {
    const drag = gesture.current;
    if (!drag) return;
    if (drag.scrollArea) {
      const area = drag.scrollArea;
      const rect = area.getBoundingClientRect();
      const edge = Math.min(48, rect.height / 4);
      const top = area.scrollTop;
      if (drag.y < rect.top + edge) area.scrollTop -= 12;
      else if (drag.y > rect.bottom - edge) area.scrollTop += 12;
      if (area.scrollTop !== top) drag.needsMeasure = true;
    }
    if (drag.needsMeasure) update(drag);
    frame.current = requestAnimationFrame(tick);
  }

  function reset() {
    const current = gesture.current;
    if (!current) return;
    gesture.current = null;
    cancelAnimationFrame(frame.current);
    const editor = root.current;
    if (editor?.hasPointerCapture(current.pointerId)) editor.releasePointerCapture(current.pointerId);
    setPreview(null);
    if (current.active) {
      requestAnimationFrame(() => root.current
        ?.querySelector<HTMLElement>(`[data-photo-id="${current.source.imageId}"] .product-image-card__thumb`)
        ?.focus({ preventScroll: true }));
    }
  }

  function start(event: PointerEvent<HTMLButtonElement>, source: PhotoLocation) {
    if (event.button !== 0 || !event.isPrimary || gesture.current || !root.current) return;
    const card = event.currentTarget.closest('[data-photo-id]');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const origin = { section: source.section, beforeImageId: nextPhotoId(card) };
    root.current.setPointerCapture(event.pointerId);
    gesture.current = {
      source,
      origin,
      target: origin,
      active: false,
      needsMeasure: false,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      originGridHeight: card.parentElement?.getBoundingClientRect().height ?? 0,
      scrollArea: root.current.closest('.admin-modal__body'),
    };
  }

  const rootProps = {
    tabIndex: -1,
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const drag = gesture.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      drag.x = event.clientX;
      drag.y = event.clientY;
      if (!drag.active) {
        if (Math.hypot(drag.x - drag.startX, drag.y - drag.startY) < 6) return;
        drag.active = true;
        root.current?.focus({ preventScroll: true });
        update(drag, true);
        frame.current = requestAnimationFrame(tick);
      } else {
        drag.needsMeasure = true;
      }
    },
    onPointerUp(event: PointerEvent<HTMLDivElement>) {
      const drag = gesture.current;
      if (drag?.pointerId !== event.pointerId) return;
      if (drag.active && drag.needsMeasure) update(drag);
      reset();
      if (drag.active && drag.target) onDrop(drag.source, drag.target);
    },
    onLostPointerCapture(event: PointerEvent<HTMLDivElement>) {
      if (gesture.current?.pointerId === event.pointerId) reset();
    },
    onKeyDownCapture(event: KeyboardEvent<HTMLDivElement>) {
      if (event.key !== 'Escape' || !gesture.current) return;
      event.preventDefault();
      reset();
    },
  };

  return { root, previewRef, preview, start, rootProps };
}
