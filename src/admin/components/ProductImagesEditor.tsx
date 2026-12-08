import { useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deleteGroupImage,
  deleteVariantImage,
  downloadGroupImage,
  downloadVariantImage,
  listGroupImages,
  listVariantImages,
  moveProductImage,
  reorderGroupImages,
  reorderVariantImages,
  updateGroupImageAlt,
  updateVariantImageAlt,
  uploadGroupImage,
  uploadVariantImage,
} from '@/api/admin';
import type { ProductImageAdminResponse } from '@/api/types';
import { ProductLightbox } from '@/components/product/ProductLightbox';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { DownloadIcon, EditIcon, EyeIcon, PlusIcon, TrashIcon } from '@/components/ui/icons';
import { formError } from '@/admin/formErrors';
import { saveFile } from '@/utils/downloadFile';
import { AdminLoading } from './AdminLoading';
import { ConfirmDialog } from './ConfirmDialog';
import { ImageAltEditor } from './ImageAltEditor';
import { useProductImageDrag } from './useProductImageDrag';
import { usePhotoLayoutAnimation } from './usePhotoLayoutAnimation';
import type { PhotoDrop, PhotoLocation, PhotoSection } from './useProductImageDrag';
import type { ProductPhotoDraft } from './useProductPhotoDrafts';
import '@/admin/imagesGrid.css';

const SECTIONS = [
  { id: 'variant', title: 'Фото исполнения' },
  { id: 'group', title: 'Общие фото модели' },
] as const;

type SelectedPhoto = { section: PhotoSection; image: ProductImageAdminResponse };
type ImagePlacement = { source: PhotoLocation; target: PhotoDrop; image: ProductImageAdminResponse; order: number[] };

function arrangePhotos(
  images: ProductImageAdminResponse[],
  section: PhotoSection,
  source: PhotoLocation,
  target: PhotoDrop,
  placed: ProductImageAdminResponse | null,
) {
  const others = images.filter(({ id }) => id !== source.imageId);
  if (target.section !== section) return others;
  const before = others.findIndex(({ id }) => id === target.beforeImageId || (target.beforeImageId === null && source.imageId > 0 && id < 0));
  const index = before === -1 ? others.length : before;
  return [...others.slice(0, index), placed, ...others.slice(index)];
}

export function ProductImagesEditor({
  variantId, groupId, productName, drafts, queueUploads, onQueue, onRemoveDraft, onMoveDraft, saveError,
}: {
  variantId?: number;
  groupId?: number;
  productName: string;
  drafts: ProductPhotoDraft[];
  queueUploads: boolean;
  onQueue: (section: PhotoSection, files: File[]) => void;
  onRemoveDraft: (id: number) => void;
  onMoveDraft: (id: number, target: PhotoDrop) => void;
  saveError: string | null;
}) {
  const client = useQueryClient();
  const variant = useQuery({
    queryKey: ['admin-variant-images', variantId],
    queryFn: () => listVariantImages(variantId!),
    enabled: variantId !== undefined,
  });
  const group = useQuery({
    queryKey: ['admin-group-images', groupId],
    queryFn: () => listGroupImages(groupId!),
    enabled: groupId !== undefined,
  });
  const imageQueries = { variant, group };
  const ids = { variant: variantId, group: groupId };
  const uploadInputs = useRef<Partial<Record<PhotoSection, HTMLInputElement>>>({});

  const [editing, setEditing] = useState<SelectedPhoto | null>(null);
  const [deleting, setDeleting] = useState<SelectedPhoto | null>(null);
  const [viewId, setViewId] = useState<number | null>(null);
  const draftsById = useMemo(() => new Map(drafts.map((draft) => [draft.image.id, draft])), [drafts]);
  const [pendingPlacement, setPendingPlacement] = useState<ImagePlacement | null>(null);

  function refresh(section: PhotoSection) {
    return client.invalidateQueries({
      queryKey: [section === 'group' ? 'admin-group-images' : 'admin-variant-images', ids[section]],
    });
  }

  const upload = useMutation({
    mutationFn: ({ section, file }: { section: PhotoSection; file: File }) =>
      section === 'group' ? uploadGroupImage(groupId!, file) : uploadVariantImage(variantId!, file),
    onSuccess: (_, { section }) => refresh(section),
  });

  const remove = useMutation({
    mutationFn: ({ section, image }: SelectedPhoto) =>
      section === 'group' ? deleteGroupImage(groupId!, image.id) : deleteVariantImage(variantId!, image.id),
    onSuccess: async (_, { section }) => {
      await refresh(section);
      setDeleting(null);
    },
  });

  const download = useMutation({
    mutationFn: ({ section, image }: SelectedPhoto) =>
      section === 'group' ? downloadGroupImage(groupId!, image.id) : downloadVariantImage(variantId!, image.id),
    onSuccess: (file, { image }) => saveFile(file, String(image.id)),
  });

  const place = useMutation({
    mutationFn: ({ source, target, order }: ImagePlacement) => {
      if (source.section !== target.section) {
        return moveProductImage(variantId!, source.imageId, {
          groupId: groupId!,
          shared: target.section === 'group',
          beforeImageId: target.beforeImageId,
        });
      }
      return target.section === 'group' ? reorderGroupImages(groupId!, order) : reorderVariantImages(variantId!, order);
    },
    onSettled: async (_, __, { source, target }) => {
      await Promise.all(source.section === target.section
        ? [refresh(source.section)]
        : [refresh(source.section), refresh(target.section)]);
      setPendingPlacement(null);
    },
  });

  const busy = upload.isPending || remove.isPending || pendingPlacement !== null || place.isPending || editing !== null || deleting !== null;

  const display = useMemo(() => ({
    variant: [...(variant.data ?? []), ...drafts.filter(({ section }) => section === 'variant').map(({ image }) => image)],
    group: [...(group.data ?? []), ...drafts.filter(({ section }) => section === 'group').map(({ image }) => image)],
  }), [variant.data, group.data, drafts]);

  function resolveDrop(source: PhotoLocation, target: PhotoDrop): PhotoDrop | null {
    if (busy) return null;
    if (source.imageId < 0) {
      if ((target.beforeImageId ?? 0) > 0) {
        return { ...target, beforeImageId: display[target.section].find(({ id }) => id < 0)?.id ?? null };
      }
      return target;
    }
    const query = imageQueries[target.section];
    if (ids[target.section] === undefined || !query.data || query.isError) return null;
    return target;
  }

  function move(source: PhotoLocation, drop: PhotoDrop) {
    const target = resolveDrop(source, drop);
    if (!target || target.beforeImageId === source.imageId) return;
    if (source.imageId < 0) {
      onMoveDraft(source.imageId, target);
      return;
    }

    const image = display[source.section].find(({ id }) => id === source.imageId);
    if (!image) return;
    const targetImages = imageQueries[target.section].data ?? [];
    const order = arrangePhotos(targetImages, target.section, source, target, image).flatMap((item) => item ? [item.id] : []);
    if (order.length === targetImages.length && order.every((id, index) => id === targetImages[index].id)) return;

    const placement = {
      source,
      target: { ...target, beforeImageId: (target.beforeImageId ?? 0) > 0 ? target.beforeImageId : null },
      image,
      order,
    };
    setPendingPlacement(placement);
    place.mutate(placement);
  }

  const { root, previewRef, preview, start: startDrag, rootProps } = useProductImageDrag(resolveDrop, move);
  const drop = preview?.target;
  const placement = preview
    ? { source: preview.source, target: drop ?? preview.origin, image: null }
    : pendingPlacement;
  const layouts = SECTIONS.map(({ id: section }) => placement
    ? arrangePhotos(display[section], section, placement.source, placement.target, placement.image)
    : display[section]);
  usePhotoLayoutAnimation(root, layouts.map((items) => items.map((item) => item?.id ?? '').join(',')).join('|'));
  const draggedImage = preview &&
    display[preview.source.section].find(({ id }) => id === preview?.source.imageId);

  function handleMoveKey(event: KeyboardEvent<HTMLButtonElement>, source: PhotoLocation) {
    const previous = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
    const next = event.key === 'ArrowRight' || event.key === 'ArrowDown';
    if (!previous && !next) return;
    event.preventDefault();
    if (event.shiftKey) {
      const section = previous ? 'variant' : 'group';
      if (section !== source.section) move(source, { section, beforeImageId: null });
      return;
    }
    const images = display[source.section].filter(({ id }) => (id < 0) === (source.imageId < 0));
    const index = images.findIndex(({ id }) => id === source.imageId);
    if (previous && index > 0) move(source, { section: source.section, beforeImageId: images[index - 1].id });
    if (next && index >= 0 && index < images.length - 1) {
      move(source, { section: source.section, beforeImageId: images[index + 2]?.id ?? null });
    }
  }

  const gallery = useMemo(() => [...display.variant, ...display.group].map((image) => ({
    id: image.id,
    alt: image.altText ?? '',
    srcset: '',
    fallback: image.thumbnailUrl ?? image.originalUrl,
    zoom: image.originalUrl,
  })), [display]);
  const viewIndex = gallery.findIndex(({ id }) => id === viewId);

  return (
    <div
      className="product-images-editor"
      aria-busy={upload.isPending || pendingPlacement !== null}
      data-drag-active={preview ? '' : undefined}
      ref={root}
      {...rootProps}
    >
      {saveError && <div className="admin-banner-error" role="alert">{saveError}</div>}
      {queueUploads && drafts.length > 0 && (
        <p className="admin-form-hint">Выбранные фото будут загружены при сохранении товара.</p>
      )}
      {place.isError && <div className="admin-banner-error" role="alert">{formError(place.error)}</div>}
      {download.isError && (
        <div className="admin-banner-error" role="alert">Не удалось скачать оригинал фото.</div>
      )}
      {SECTIONS.map(({ id: section, title }, index) => {
        const query = imageQueries[section];
        const images = layouts[index];
        return (
          <section className="product-images-editor__section" key={section}>
            <div className="product-images-editor__header">
              <h3>{title}</h3>
              <Button
                size="sm"
                type="button"
                disabled={busy || Boolean(preview)}
                onClick={() => uploadInputs.current[section]?.click()}
              >
                <PlusIcon width={16} height={16} />
                {upload.isPending && upload.variables.section === section ? 'Загрузка…' : 'Загрузить фото'}
              </Button>
              <input
                ref={(node) => {
                  if (node) uploadInputs.current[section] = node;
                  else delete uploadInputs.current[section];
                }}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple={queueUploads}
                hidden
                onChange={(event) => {
                  const files = Array.from(event.currentTarget.files ?? []);
                  event.currentTarget.value = '';
                  if (busy || files.length === 0) return;
                  if (queueUploads) onQueue(section, files);
                  else upload.mutate({ section, file: files[0] });
                }}
              />
            </div>
            {upload.isError && upload.variables?.section === section && (
              <div className="admin-banner-error" role="alert">{formError(upload.error)}</div>
            )}
            {query.isLoading && <AdminLoading label="Загрузка фото…" />}
            {query.isError && <ErrorState description="Не удалось загрузить фото." onRetry={query.refetch} />}
            <div
              className="product-images-grid"
              data-photo-section={section}
              data-drop-target={drop?.section === section ? '' : undefined}
              style={preview?.source.section === section ? { minHeight: preview.originGridHeight } : undefined}
            >
              {images.map((image) => {
                if (!image) {
                  return (
                    <div className="product-image-card__placeholder" key="placeholder" aria-hidden="true"
                      data-photo-placeholder style={{ height: preview?.height }} />
                  );
                }
                const source = { section, imageId: image.id };
                const draft = draftsById.get(image.id);
                const photoName = draft?.file.name || image.altText;
                return (
                  <div
                    className="product-image-card"
                    key={image.id}
                    data-photo-id={image.id}
                    data-moving={pendingPlacement?.source.imageId === image.id ? '' : undefined}
                  >
                    <button
                      type="button"
                      className="product-image-card__thumb"
                      disabled={busy}
                      aria-label="Переместить фото"
                      title="Перетащите фото. Стрелки меняют порядок, Shift со стрелками вверх или вниз меняет раздел."
                      onPointerDown={(event) => startDrag(event, source)}
                      onKeyDown={(event) => handleMoveKey(event, source)}
                    >
                      <img
                        src={image.thumbnailUrl ?? image.originalUrl}
                        alt=""
                        draggable={false}
                        loading="lazy"
                        onError={(event) => {
                          if (event.currentTarget.getAttribute('src') !== image.originalUrl) {
                            event.currentTarget.src = image.originalUrl;
                          }
                        }}
                      />
                    </button>
                    <div className="product-image-card__actions">
                      <button
                        type="button"
                        className="admin-table__icon-btn product-image-card__handle"
                        aria-label={photoName ? `Открыть фото «${photoName}»` : 'Открыть фото'}
                        title="Открыть фото"
                        disabled={place.isPending || Boolean(preview)}
                        onClick={() => setViewId(image.id)}
                      >
                        <EyeIcon width={16} height={16} />
                      </button>
                      <button
                        type="button"
                        className="admin-table__icon-btn"
                        disabled={busy || Boolean(preview) || download.isPending}
                        aria-label="Скачать оригинал"
                        title="Скачать оригинал"
                        onClick={() => {
                          if (draft) saveFile({ blob: draft.file, filename: draft.file.name }, draft.file.name);
                          else download.mutate({ section, image });
                        }}
                      >
                        <DownloadIcon width={16} height={16} />
                      </button>
                      {!draft && (
                        <button type="button" className="admin-table__icon-btn" disabled={busy || Boolean(preview)}
                          aria-label="Редактировать alt-текст" onClick={() => setEditing({ section, image })}>
                          <EditIcon width={16} height={16} />
                        </button>
                      )}
                      <button type="button" className="admin-table__icon-btn admin-table__icon-btn--danger"
                        disabled={busy || Boolean(preview)} aria-label="Удалить фото"
                        onClick={() => {
                          if (draft) onRemoveDraft(image.id);
                          else {
                            remove.reset();
                            setDeleting({ section, image });
                          }
                        }}>
                        <TrashIcon width={16} height={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
              {!query.isLoading && !query.isError && images.length === 0 && (
                <div className="admin-empty">Фото пока нет.</div>
              )}
            </div>
          </section>
        );
      })}

      {preview && draggedImage && createPortal(
        <div
          className="product-image-card product-images-editor__drag-preview"
          aria-hidden="true"
          ref={previewRef}
          style={{
            translate: preview.translate,
            width: preview.width,
            height: preview.height,
          }}
        >
          <div className="product-image-card__thumb">
            <img src={draggedImage.thumbnailUrl ?? draggedImage.originalUrl} alt="" draggable={false} />
          </div>
          <div className="product-image-card__actions">
            <span className="admin-table__icon-btn"><EyeIcon width={16} height={16} /></span>
            <span className="admin-table__icon-btn"><DownloadIcon width={16} height={16} /></span>
            {draggedImage.id > 0 && <span className="admin-table__icon-btn"><EditIcon width={16} height={16} /></span>}
            <span className="admin-table__icon-btn"><TrashIcon width={16} height={16} /></span>
          </div>
        </div>,
        document.body,
      )}

      {viewIndex >= 0 && createPortal(
        <ProductLightbox
          images={gallery}
          index={viewIndex}
          productName={productName}
          onIndexChange={(index) => setViewId(gallery[index]?.id ?? null)}
          onClose={() => setViewId(null)}
        />,
        document.body,
      )}

      {editing && (
        <ImageAltEditor
          image={editing.image}
          onSave={(body) => editing.section === 'group'
            ? updateGroupImageAlt(groupId!, editing.image.id, body)
            : updateVariantImageAlt(variantId!, editing.image.id, body)}
          onClose={() => setEditing(null)}
          onSaved={() => {
            void refresh(editing.section);
            setEditing(null);
          }}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        portal
        title="Удалить фото?"
        description="Фото будет удалено безвозвратно."
        onCancel={() => { if (!remove.isPending) setDeleting(null); }}
        isPending={remove.isPending}
        error={formError(remove.error)}
        onConfirm={() => { if (deleting) remove.mutate(deleting); }}
      />
    </div>
  );
}
