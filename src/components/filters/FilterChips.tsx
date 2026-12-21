import { useEffect, useState } from 'react';
import { CloseIcon } from '@/components/ui/icons';
import { OptionDialogTrigger } from './OptionDialogTrigger';
import type { FilterOption } from './filterModel';
import './Filters.css';

export interface FilterChipItem {
  key: string;
  title: string;
  count?: number;
  option?: FilterOption;
  removeLabel?: string;
  clear: () => void;
}

interface ChipEntry {
  item: FilterChipItem;
  phase: 'present' | 'entering' | 'leaving';
}

interface ChipList {
  signature: string;
  entries: ChipEntry[];
}

export function FilterChips({ items, label, inline = false, onOpenOption }: {
  items: FilterChipItem[];
  label: string;
  inline?: boolean;
  onOpenOption?: (key: string, trigger: HTMLButtonElement) => void;
}) {
  const signature = JSON.stringify(items.map(({ key, title, count, removeLabel }) => [key, title, count, removeLabel]));
  const [list, setList] = useState<ChipList>(() => ({
    signature,
    entries: items.map((item) => ({ item, phase: 'present' })),
  }));

  const active = new Map(items.map((item) => [item.key, item]));

  if (list.signature !== signature) {
    const previous = new Map(list.entries.map((entry) => [entry.item.key, entry]));
    const entries: ChipEntry[] = items.map((item) => {
      const was = previous.get(item.key);
      return { item, phase: !was || was.phase === 'leaving' ? 'entering' : was.phase };
    });
    list.entries.forEach((entry, index) => {
      if (!active.has(entry.item.key)) {
        entries.splice(index, 0, entry.phase === 'leaving' ? entry : { ...entry, phase: 'leaving' });
      }
    });
    setList({ signature, entries });
  }

  useEffect(() => {
    const leaving = new Set(list.entries.filter((entry) => entry.phase === 'leaving'));
    if (leaving.size === 0) return;
    const timeout = setTimeout(() => {
      setList((current) => ({
        ...current,
        entries: current.entries.filter((entry) => !leaving.has(entry)),
      }));
    }, 250);
    return () => clearTimeout(timeout);
  }, [list.entries]);

  if (list.entries.length === 0) return null;

  return (
    <div className={`filter-chips${inline ? ' filter-chips--inline' : ''}`} aria-label={label}>
      {list.entries.map((entry) => {
        const item = active.get(entry.item.key) ?? entry.item;
        const leaving = entry.phase === 'leaving';
        const content = (
          <>
            <span>{item.title}</span>
            {item.count !== undefined && <span className="filter-chip__count">{item.count}</span>}
          </>
        );

        return (
          <span key={item.key}
            className={`filter-chip${entry.phase === 'present' ? '' : ` filter-chip--${entry.phase}`}`}
            aria-hidden={leaving || undefined}
            onAnimationEnd={(event) => {
              if (!leaving || event.target !== event.currentTarget || event.animationName !== 'filter-chip-out') return;
              setList((current) => ({
                ...current,
                entries: current.entries.filter((candidate) => candidate !== entry),
              }));
            }}>
            {item.option && !leaving ? (
              onOpenOption ? (
                <button type="button" className="filter-chip__open" aria-haspopup="dialog"
                  onClick={(event) => onOpenOption(item.key, event.currentTarget)}>{content}</button>
              ) : (
                <OptionDialogTrigger option={item.option} placement="chip" className="filter-chip__open">
                  {content}
                </OptionDialogTrigger>
              )
            ) : content}
            <button type="button" className="filter-chip__remove" disabled={leaving} onClick={item.clear}
              aria-label={item.removeLabel ?? `Сбросить: ${item.title}`}>
              <CloseIcon width={14} height={14} />
            </button>
          </span>
        );
      })}
    </div>
  );
}
