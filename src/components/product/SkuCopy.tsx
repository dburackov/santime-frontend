'use client';

import './SkuCopy.css';
import { CopyValue } from '@/components/ui/CopyValue';

interface SkuCopyProps {
  sku: string;
  /** У правого края экрана подсказку «Скопировано» прижимаем вправо, иначе она уедет за край. */
  tooltipAlign?: 'center' | 'end';
}

export function SkuCopy({ sku, tooltipAlign = 'center' }: SkuCopyProps) {
  return (
    <span className={`sku-copy${tooltipAlign === 'end' ? ' sku-copy--end' : ''}`}>
      Артикул:
      <CopyValue value={sku} title="Скопировать артикул" />
    </span>
  );
}
