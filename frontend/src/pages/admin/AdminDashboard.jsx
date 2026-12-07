import { useCallback, useEffect, useState } from 'react';
import api from '../../api/axios';
import { useSocketEvent } from '../../context/SocketContext';
import { PageHeader, Spinner, pkr } from '../../components/ui';

function Bars({ title, rows, color = 'bg-brand-600' }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="card">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {rows.length === 0 && <p className="text-sm text-slate-500">No data yet.</p>}
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r._id} className="text-sm">
            <div className="mb-0.5 flex justify-between"><span>{r._id}</span><span className="font-semibold">{r.count}</span></div>
            <div className="h-2 rounded-full bg-slate-100"><div className={`h-2 rounded-full ${color}`} style={{ width: `${(r.count / max) * 100}%` }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [s, setS] = useState(null);
  const load = useCallback(() => api.get('/admin/stats').then((r) => setS(r.data.stats)), []);
  useEffect(() => { load(); }, [load]);
  useSocketEvent('booking:updated', load);
  useSocketEvent('provider:applied', load);

  if (!s) return <Spinner />;
  const pendingProviders = s.providers.find((p) => p._id === 'pending')?.count || 0;
  const maxRev = Math.max(1, ...s.revenueByDay.map((d) => d.total));
  const cards = [
    ['Total bookings', s.totalBookings], ['Revenue (simulated)', pkr(s.revenue.total)],
    ['Paid bookings', s.revenue.payments], ['Providers awaiting review', pendingProviders],
  ];
  return (
    <>
      <PageHeader title="Admin dashboard" subtitle="Live marketplace overview." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([k, v]) => <div key={k} className="card"><p className="text-sm text-slate-500">{k}</p><p className="mt-1 text-2xl font-extrabold text-brand-700">{v}</p></div>)}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Bars title="Bookings by status" rows={s.byStatus} />
        <Bars title="Bookings by category" rows={s.byCategory} color="bg-indigo-500" />
        <Bars title="Bookings by area" rows={s.byArea} color="bg-amber-500" />
      </div>
      <div className="card mt-6">
        <h2 className="mb-3 font-semibold">Revenue, last days (simulated)</h2>
        {s.revenueByDay.length === 0 ? <p className="text-sm text-slate-500">No payments yet.</p> : (
          <div className="flex h-40 items-end gap-2">
            {s.revenueByDay.map((d) => (
              <div key={d._id} className="flex flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] text-slate-500">{d.total}</span>
                <div className="w-full rounded-t bg-brand-600" style={{ height: `${(d.total / maxRev) * 100}%`, minHeight: 4 }} />
                <span className="text-[10px] text-slate-400">{d._id.slice(5)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
