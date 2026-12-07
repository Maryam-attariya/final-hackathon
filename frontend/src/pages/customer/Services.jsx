import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { Empty, PageHeader, Spinner, pkr } from '../../components/ui';

const icons = { 'Home Services': '🛠️', Health: '🩺', 'Bills & Top-ups': '💡', Education: '🎓' };

export default function Services() {
  const [services, setServices] = useState(null);
  const [category, setCategory] = useState('All');
  const [q, setQ] = useState('');

  useEffect(() => {
    api.get('/services').then((r) => setServices(r.data.services));
  }, []);

  const categories = useMemo(() => ['All', ...new Set((services || []).map((s) => s.category))], [services]);
  const shown = (services || []).filter((s) => (category === 'All' || s.category === category) && s.name.toLowerCase().includes(q.toLowerCase()));

  if (!services) return <Spinner />;
  return (
    <>
      <PageHeader title="What do you need today?" subtitle="Book trusted, verified providers in your area." />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {categories.map((c) => (
          <button key={c} onClick={() => setCategory(c)} className={`rounded-full px-4 py-1.5 text-sm font-medium ${category === c ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'}`}>{c}</button>
        ))}
        <input className="input ml-auto max-w-xs" placeholder="Search services…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {shown.length === 0 ? <Empty>No services match your search.</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((s) => (
            <Link key={s._id} to={`/book/${s._id}`} className="card group transition hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-2xl">{icons[s.category] || '✨'}</div>
              <h3 className="font-semibold text-slate-900 group-hover:text-brand-700">{s.name}</h3>
              <p className="text-xs text-slate-500">{s.category}</p>
              <p className="mt-3 text-sm font-medium text-brand-700">{pkr(s.minPrice)} – {pkr(s.maxPrice)}</p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
