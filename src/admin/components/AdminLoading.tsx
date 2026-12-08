import './AdminLoading.css';

export function AdminLoading({ label }: { label: string }) {
  return (
    <div className="admin-loading" role="status">
      <span className="admin-loading__spinner" aria-hidden="true" />
      {label}
    </div>
  );
}
