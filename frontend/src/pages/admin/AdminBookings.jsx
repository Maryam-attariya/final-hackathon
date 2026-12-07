import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../../api/axios';
import { useSocketEvent } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import { Empty, PageHeader, Spinner, StatusBadge, pkr } from '../../components/ui';
import { Link } from 'react-router-dom';

const STATUS = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'];
const CATEGORIES = ['Home Services', 'Health', 'Bills & Top-ups', 'Education'];

export default function AdminBookings() {
  const toast = useToast();
  const [areas, setAreas] = useState([]);
  const [f, setF] = useState({ search: '', status: '', category: '', area: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);

  useEffect(() => { api.get('/services').then((r) => setAreas(r.data.areas)); }, []);
  const params = useCallback(() => Object.fromEntries(Object.entries({ ...f, page }).filter(([, v]) => v !== '')), [f, page]);
  const load = useCallback(() => api.get('/admin/bookings', { params: params() }).then((r) => setData(r.data)), [params]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useSocketEvent('booking:updated', load);

  const set = (k) => (e) => { setPage(1); setF({ ...f, [k]: e.target.value }); };
  const exportCsv = async () => {
    try {
      const r = await api.get('/admin/export/bookings.csv', { params: params(), responseType: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(r.data);
      a.download = 'sahulat-bookings.csv';
      a.click();
    } catch (e) { toast(errMsg(e), 'error'); }
  };

  return (
    <>
      <PageHeader title="All bookings" subtitle="Search, filter and export."><button className="btn-outline" onClick={exportCsv}>⬇ Export CSV</button></PageHeader>
      <div className="card mb-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <input className="input lg:col-span-2" placeholder="Search tracking no., service, address…" value={f.search} onChange={set('search')} />
        <select className="input" value={f.status} onChange={set('status')}><option value="">All statuses</option>{STATUS.map((s) => <option key={s}>{s}</option>)}</select>
        <select className="input" value={f.category} onChange={set('category')}><option value="">All categories</option>{CATEGORIES.map((s) => <option key={s}>{s}</option>)}</select>
        <select className="input" value={f.area} onChange={set('area')}><option value="">All areas</option>{areas.map((s) => <option key={s}>{s}</option>)}</select>
        <div className="flex gap-2 sm:col-span-3 lg:col-span-6">
          <label className="text-xs text-slate-500">From <input className="input" type="date" value={f.from} onChange={set('from')} /></label>
          <label className="text-xs text-slate-500">To <input className="input" type="date" value={f.to} onChange={set('to')} /></label>
          <button className="btn-outline self-end" onClick={() => { setPage(1); setF({ search: '', status: '', category: '', area: '', from: '', to: '' }); }}>Reset</button>
        </div>
      </div>
      {!data ? <Spinner /> : data.bookings.length === 0 ? <Empty>No bookings match these filters.</Empty> : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>{['Tracking', 'Service', 'Area', 'Customer', 'Provider', 'When', 'Price', 'Status', ''].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y">
              {data.bookings.map((b) => (
                <tr key={b._id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 font-semibold">{b.trackingNo}</td><td className="px-3 py-2">{b.serviceName}</td><td className="px-3 py-2">{b.area}</td>
                  <td className="px-3 py-2">{b.customer?.name}</td><td className="px-3 py-2">{b.provider?.name || '—'}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{b.scheduledDate} {b.slot}</td><td className="px-3 py-2">{pkr(b.price)}</td>
                  <td className="px-3 py-2"><StatusBadge status={b.status} /></td>
                  <td className="px-3 py-2"><Link className="text-brand-700 hover:underline" to={`/track/${b.trackingNo}`}>Track</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          <button className="btn-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
          <span>Page {data.page} / {data.pages} ({data.total})</span>
          <button className="btn-outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </>
  );
}
