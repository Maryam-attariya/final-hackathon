import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg } from '../api/axios';
import { Spinner, fmtDateTime, pkr } from '../components/ui';

export default function Receipt() {
  const { id } = useParams();
  const [r, setR] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get(`/bookings/${id}/receipt`).then((x) => setR(x.data)).catch((e) => setError(errMsg(e))); }, [id]);

  if (error) return <div className="card text-red-700">{error}</div>;
  if (!r) return <Spinner />;
  const { booking: b, payment: p, qr, trackingUrl } = r;
  const rows = [
    ['Receipt no.', p.receiptNo], ['Tracking no.', b.trackingNo], ['Service', `${b.serviceName} (${b.category})`],
    ['Customer', b.customer?.name], ['Provider', b.provider?.name], ['Scheduled', `${b.scheduledDate} at ${b.slot}`],
    ['Area', b.area], ['Payment method', 'Sahulat Wallet (simulated)'], ['Paid on', fmtDateTime(p.createdAt)],
  ];
  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-4 flex justify-between print:hidden">
        <Link to={`/bookings/${id}`} className="text-sm text-slate-500">← Back to booking</Link>
        <button className="btn-outline" onClick={() => window.print()}>Print / Save PDF</button>
      </div>
      <div className="card space-y-5">
        <div className="flex items-center justify-between border-b pb-4">
          <div className="flex items-center gap-2 font-extrabold text-brand-700"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">S</span> Sahulat</div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">PAID</span>
        </div>
        <dl className="space-y-2 text-sm">
          {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
        </dl>
        <div className="flex items-center justify-between border-t pt-4">
          <span className="font-semibold">Total paid</span><span className="text-2xl font-extrabold text-brand-700">{pkr(p.amount)}</span>
        </div>
        <div className="flex items-center gap-4 rounded-lg bg-slate-50 p-3">
          <img src={qr} alt="QR code to track booking" className="h-28 w-28" />
          <p className="text-xs text-slate-500">Scan to open the public tracking page (limited info).<br /><span className="break-all text-slate-400">{trackingUrl}</span></p>
        </div>
      </div>
    </div>
  );
}
