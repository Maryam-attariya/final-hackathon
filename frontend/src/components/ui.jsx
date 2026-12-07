export const STATUSES = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed'];

const colors = {
  Requested: 'bg-amber-100 text-amber-800',
  Accepted: 'bg-blue-100 text-blue-800',
  'On the way': 'bg-indigo-100 text-indigo-800',
  'In Progress': 'bg-purple-100 text-purple-800',
  Completed: 'bg-emerald-100 text-emerald-800',
  Cancelled: 'bg-red-100 text-red-700',
  pending: 'bg-amber-100 text-amber-800',
  verified: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-700',
  paid: 'bg-emerald-100 text-emerald-800',
  unpaid: 'bg-slate-100 text-slate-600',
};

export const StatusBadge = ({ status }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${colors[status] || 'bg-slate-100'}`}>{status}</span>
);

export const VerifiedBadge = () => (
  <span title="Verified by Sahulat" className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
    <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor"><path d="M10 0l2.5 2 3.2-.3 1 3 2.8 1.6-.8 3.1 .8 3.1-2.8 1.6-1 3-3.2-.3L10 20l-2.5-2-3.2.3-1-3L0.5 13.7l.8-3.1L.5 7.5l2.8-1.6 1-3 3.2.3z" /><path d="M8.5 13.5l-3-3 1.2-1.2 1.8 1.8 4.3-4.3 1.2 1.2z" fill="#fff" /></svg>
    Verified
  </span>
);

export const Spinner = ({ text = 'Loading…' }) => (
  <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
    <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
    {text}
  </div>
);

export const Stars = ({ value = 0, count }) => (
  <span className="inline-flex items-center gap-1 text-sm text-amber-500">
    ★ <span className="font-semibold text-slate-700">{value ? Number(value).toFixed(1) : 'New'}</span>
    {count ? <span className="text-xs text-slate-400">({count})</span> : null}
  </span>
);

export const PageHeader = ({ title, subtitle, children }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
    <div className="flex gap-2">{children}</div>
  </div>
);

export const Empty = ({ children }) => (
  <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500">{children}</div>
);

export const pkr = (n) => `PKR ${Number(n || 0).toLocaleString('en-PK')}`;
export const fmtDateTime = (d) => new Date(d).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' });

// Append-only status history, newest at the bottom.
export function Timeline({ history = [] }) {
  return (
    <ol className="relative ml-3 border-l-2 border-slate-200">
      {history.map((h, i) => (
        <li key={i} className="mb-5 ml-5 last:mb-0">
          <span className={`absolute -left-[9px] mt-1 h-4 w-4 rounded-full border-2 border-white ${h.status === 'Cancelled' ? 'bg-red-500' : 'bg-brand-600'}`} />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={h.status} />
            <span className="text-xs text-slate-500">{fmtDateTime(h.at)}</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {h.by?.name ? `by ${h.by.name} (${h.byRole})` : h.byRole ? `by ${h.byRole}` : ''}
            {h.note ? ` · ${h.note}` : ''}
          </p>
        </li>
      ))}
    </ol>
  );
}

// Progress steps for the happy path.
export function ProgressSteps({ status }) {
  if (status === 'Cancelled') return <div className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">This booking was cancelled.</div>;
  const idx = STATUSES.indexOf(status);
  return (
    <div className="flex items-center">
      {STATUSES.map((s, i) => (
        <div key={s} className="flex flex-1 items-center last:flex-none">
          <div className="flex flex-col items-center">
            <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${i <= idx ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-500'}`}>{i < idx ? '✓' : i + 1}</div>
            <span className={`mt-1 hidden text-[11px] sm:block ${i <= idx ? 'font-semibold text-brand-700' : 'text-slate-400'}`}>{s}</span>
          </div>
          {i < STATUSES.length - 1 && <div className={`mx-1 h-0.5 flex-1 ${i < idx ? 'bg-brand-600' : 'bg-slate-200'}`} />}
        </div>
      ))}
    </div>
  );
}
