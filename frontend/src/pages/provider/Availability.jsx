import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { PageHeader, Spinner } from '../../components/ui';

const today = () => new Date().toISOString().slice(0, 10);

export default function Availability() {
  const toast = useToast();
  const [slots, setSlots] = useState(null);
  const [date, setDate] = useState(today());
  const [chosen, setChosen] = useState([]);
  const [saved, setSaved] = useState([]);

  const load = () => api.get('/providers/me/availability', { params: { from: today() } }).then((r) => setSaved(r.data.availability));
  useEffect(() => { api.get('/services').then((r) => setSlots(r.data.slots)); load(); }, []);
  useEffect(() => { setChosen(saved.filter((s) => s.date === date).map((s) => s.slot)); }, [date, saved]);

  const toggle = (s) => setChosen((c) => (c.includes(s) ? c.filter((x) => x !== s) : [...c, s]));
  const save = async () => {
    try {
      await api.put('/providers/me/availability', { date, slots: chosen });
      toast('Availability saved. Customers can only book these slots, and a slot already booked can never be double-booked.', 'success');
      load();
    } catch (e) { toast(errMsg(e), 'error'); }
  };

  if (!slots) return <Spinner />;
  const days = [...new Set(saved.map((s) => s.date))];
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Availability" subtitle="Open the slots you can work. If you set nothing for a day, all standard slots are open." />
      <div className="card space-y-4">
        <div><label className="label">Date</label><input className="input max-w-xs" type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {slots.map((s) => (
            <button key={s} type="button" onClick={() => toggle(s)} className={`rounded-lg border px-3 py-2 text-sm font-medium ${chosen.includes(s) ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 hover:bg-slate-100'}`}>{s}</button>
          ))}
        </div>
        <button className="btn-primary" onClick={save}>Save this day</button>
      </div>
      {days.length > 0 && (
        <div className="card mt-6">
          <h2 className="mb-3 font-semibold">Upcoming days you configured</h2>
          <ul className="space-y-2 text-sm">
            {days.map((d) => <li key={d}><button className="font-semibold text-brand-700" onClick={() => setDate(d)}>{d}</button>: {saved.filter((s) => s.date === d).map((s) => s.slot).join(', ')}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
