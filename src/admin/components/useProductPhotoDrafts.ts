import { useEffect, useRef, useState } from 'react';
import type { ProductImageAdminResponse } from '@/api/types';
import type { PhotoDrop, PhotoSection } from './useProductImageDrag';

export type ProductPhotoDraft = {
  section: PhotoSection;
  file: File;
  image: ProductImageAdminResponse;
};

export function useProductPhotoDrafts() {
  const [drafts, setDrafts] = useState<ProductPhotoDraft[]>([]);
  const urls = useRef(new Map<number, string>());
  const nextId = useRef(-1);

  useEffect(() => {
    const activeUrls = urls.current;
    return () => {
      activeUrls.forEach((url) => URL.revokeObjectURL(url));
      activeUrls.clear();
    };
  }, []);

  function add(section: PhotoSection, files: File[]) {
    const added = files.map((file) => {
      const id = nextId.current--;
      const originalUrl = URL.createObjectURL(file);
      urls.current.set(id, originalUrl);
      return { section, file, image: { id, originalUrl, sortOrder: 0, altText: null } };
    });
    setDrafts((previous) => [...previous, ...added]);
  }

  function remove(id: number) {
    const url = urls.current.get(id);
    if (url) URL.revokeObjectURL(url);
    urls.current.delete(id);
    setDrafts((previous) => previous.filter(({ image }) => image.id !== id));
  }

  function move(id: number, target: PhotoDrop) {
    setDrafts((previous) => {
      const draft = previous.find(({ image }) => image.id === id);
      if (!draft || target.beforeImageId === id) return previous;
      const next = previous.filter(({ image }) => image.id !== id);
      const at = next.findIndex(({ image }) => image.id === target.beforeImageId);
      next.splice(at === -1 ? next.length : at, 0, { ...draft, section: target.section });
      return next;
    });
  }

  function clear() {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current.clear();
    setDrafts([]);
  }

  return { drafts, add, remove, move, clear };
}
