import React from 'react';
import { Loader2, Inbox, X } from 'lucide-react';

/** Shared building blocks for every admin screen. */

export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-wrap items-start justify-between gap-4">
    <div>
      <h1 className="text-2xl font-bold text-[#17231C] tracking-tight">{title}</h1>
      {subtitle && <p className="text-sm text-[#526258] mt-1">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-2">{actions}</div>}
  </div>
);

export const Badge: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${className}`}
  >
    {children}
  </span>
);

export const StatCard: React.FC<{
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
}> = ({ label, value, hint, accent }) => (
  <div
    className={`rounded-2xl border p-5 ${accent ? 'bg-[#153F2D] border-[#153F2D] text-white' : 'bg-white border-[#E5EAE3]'}`}
  >
    <p className={`text-xs font-semibold ${accent ? 'text-[#B9CFC2]' : 'text-[#526258]'}`}>{label}</p>
    <p className={`text-2xl font-bold mt-1.5 tabular-nums ${accent ? 'text-white' : 'text-[#17231C]'}`}>{value}</p>
    {hint && <p className={`text-[11px] mt-1 ${accent ? 'text-[#9FBBA9]' : 'text-[#7A8A80]'}`}>{hint}</p>}
  </div>
);

export const Panel: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`rounded-2xl border border-[#E5EAE3] bg-white ${className}`}>{children}</div>
);

export const PanelHeader: React.FC<{ title: string; action?: React.ReactNode }> = ({ title, action }) => (
  <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E5EAE3]">
    <h2 className="text-sm font-bold text-[#17231C]">{title}</h2>
    {action}
  </div>
);

export const EmptyState: React.FC<{ title: string; description?: string; action?: React.ReactNode }> = ({
  title,
  description,
  action,
}) => (
  <div className="flex flex-col items-center justify-center text-center py-14 px-6">
    <div className="w-11 h-11 rounded-xl bg-[#F7F8F4] border border-[#E5EAE3] flex items-center justify-center text-[#526258]">
      <Inbox className="w-5 h-5" />
    </div>
    <p className="text-sm font-semibold text-[#17231C] mt-4">{title}</p>
    {description && <p className="text-xs text-[#526258] mt-1 max-w-sm">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const PageLoader: React.FC<{ label?: string }> = ({ label = 'Loading…' }) => (
  <div className="flex items-center justify-center gap-2 py-20 text-sm text-[#526258]">
    <Loader2 className="w-4 h-4 animate-spin" />
    {label}
  </div>
);

export const ErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 flex flex-wrap items-center justify-between gap-3">
    <span>{message}</span>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="px-3.5 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold hover:bg-red-100"
      >
        Try again
      </button>
    )}
  </div>
);

export const Field: React.FC<{
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}> = ({ label, htmlFor, hint, error, children }) => (
  <div>
    <label htmlFor={htmlFor} className="block text-xs font-semibold text-[#17231C] mb-1.5">
      {label}
    </label>
    {children}
    {hint && !error && <p className="text-[11px] text-[#7A8A80] mt-1">{hint}</p>}
    {error && <p className="text-[11px] text-red-600 mt-1">{error}</p>}
  </div>
);

export const inputClass =
  'w-full rounded-xl border border-[#E5EAE3] bg-white px-3.5 py-2.5 text-sm text-[#17231C] placeholder:text-[#9AA79F] focus:outline-none focus:ring-2 focus:ring-[#153F2D]/20 focus:border-[#153F2D]';

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }
> = ({ variant = 'primary', className = '', ...props }) => {
  const variants: Record<string, string> = {
    primary: 'bg-[#153F2D] text-white hover:bg-[#245B40]',
    secondary: 'bg-white text-[#17231C] border border-[#E5EAE3] hover:bg-[#F7F8F4]',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    ghost: 'text-[#526258] hover:bg-[#F7F8F4] hover:text-[#17231C]',
  };
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-55 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    />
  );
};

export const Modal: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}> = ({ open, title, onClose, children, footer, wide }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[#17231C]/45" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative bg-white rounded-2xl border border-[#E5EAE3] shadow-2xl w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} max-h-[85vh] flex flex-col`}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E5EAE3]">
          <h2 className="text-sm font-bold text-[#17231C]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#526258] hover:bg-[#F7F8F4]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-[#E5EAE3] flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
};

export const Pagination: React.FC<{
  page: number;
  pages: number;
  total: number;
  onChange: (page: number) => void;
}> = ({ page, pages, total, onChange }) => {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-[#E5EAE3] text-xs text-[#526258]">
      <span className="tabular-nums">
        Page {page} of {pages} · {total} total
      </span>
      <div className="flex gap-2">
        <Button variant="secondary" className="px-3 py-1.5 text-xs" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <Button
          variant="secondary"
          className="px-3 py-1.5 text-xs"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
};

/** Minimal bar chart for the revenue trend — no chart library needed. */
export const BarChart: React.FC<{ points: { label: string; value: number }[]; format: (value: number) => string }> = ({
  points,
  format,
}) => {
  const max = Math.max(...points.map((p) => p.value), 1);
  return (
    <div className="px-5 py-5">
      <div className="flex items-stretch gap-1.5 h-36">
        {points.map((point) => (
          <div key={point.label} className="flex-1 flex flex-col items-center gap-1.5 group relative">
            <div className="w-full flex-1 flex items-end">
              <div
                className="w-full rounded-t-md bg-[#153F2D]/85 group-hover:bg-[#153F2D] transition-colors min-h-[3px]"
                style={{ height: `${Math.max((point.value / max) * 100, 3)}%` }}
                title={`${point.label}: ${format(point.value)}`}
              />
            </div>
            <span className="text-[9px] text-[#7A8A80] tabular-nums">{point.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};