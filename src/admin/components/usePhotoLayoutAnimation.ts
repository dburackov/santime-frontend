import { useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';

type Position = { x: number; y: number };

export function usePhotoLayoutAnimation(root: RefObject<HTMLDivElement | null>, layoutKey: string) {
  const positions = useRef(new Map<string, Position>());
  const animations = useRef(new WeakMap<HTMLElement, Animation>());

  useLayoutEffect(() => {
    const editor = root.current;
    if (!editor) return;
    const cards = Array.from(editor.querySelectorAll<HTMLElement>('[data-photo-id]'), (card) => {
      const animation = animations.current.get(card);
      const transform = animation ? getComputedStyle(card).transform : 'none';
      return { card, animation, offset: new DOMMatrixReadOnly(transform === 'none' ? undefined : transform) };
    });
    for (const { animation } of cards) animation?.cancel();

    const editorRect = editor.getBoundingClientRect();
    const next = new Map<string, Position>();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const moves = cards.map(({ card, offset }) => {
      const id = card.dataset.photoId!;
      const rect = card.getBoundingClientRect();
      const position = { x: rect.left - editorRect.left, y: rect.top - editorRect.top };
      next.set(id, position);
      const old = positions.current.get(id) ?? position;
      return { card, dx: old.x + offset.e - position.x, dy: old.y + offset.f - position.y };
    });

    if (!reducedMotion) {
      for (const { card, dx, dy } of moves) {
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
        animations.current.set(card, card.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
          { duration: 180, easing: 'ease-out' },
        ));
      }
    }

    positions.current = next;
  }, [root, layoutKey]);
}
