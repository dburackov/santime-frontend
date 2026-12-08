'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouteParams } from '@/hooks/useRouteParams';
import { listAttributes } from '@/api/admin';
import { AttributeOptionsEditor } from '@/admin/components/AttributeOptionsEditor';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';

export function AttributeOptionsPage() {
  const { attributeId: attributeIdParam } = useRouteParams<{ attributeId: string }>();
  const attributeId = Number(attributeIdParam);
  const { data: attributes } = useQuery({ queryKey: ['admin-attributes'], queryFn: listAttributes });
  const attribute = attributes?.find((item) => item.id === attributeId);

  return (
    <div className="admin-page">
      <Breadcrumbs
        items={[{ label: 'Атрибуты', to: '/admin/attributes' }, { label: attribute?.name ?? '…' }]}
      />
      <AttributeOptionsEditor attributeId={attributeId} heading={`Значения: ${attribute?.name ?? ''}`} />
    </div>
  );
}
