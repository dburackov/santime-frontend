'use client';

import { useSyncExternalStore, type RefObject } from 'react';
import './FilterPanel.css';
import { DesktopFilters } from './DesktopFilters';
import { MobileFilters } from './MobileFilters';
import type { FilterResultState } from './FilterResult';
import type { FilterData, FilterOption } from './filterModel';

const DESKTOP_MEDIA = '(min-width: 1024px)';

function subscribeToDesktop(onChange: () => void) {
  const media = window.matchMedia(DESKTOP_MEDIA);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

interface FilterPanelProps extends FilterData, FilterResultState {
  options: FilterOption[];
  mobileDialogRef: RefObject<HTMLDialogElement | null>;
}

export function FilterPanel(props: FilterPanelProps) {
  const isDesktop = useSyncExternalStore(
    subscribeToDesktop,
    () => window.matchMedia(DESKTOP_MEDIA).matches,
    () => true,
  );
  return (
    <>
      {isDesktop && <DesktopFilters {...props} />}
      <MobileFilters {...props} />
    </>
  );
}
