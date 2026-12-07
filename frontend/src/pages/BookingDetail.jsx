import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocketEvent } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { ProgressSteps, Spinner, StatusBadge, Timeline, pkr } from '../components/ui';

const NEXT = { Accepted: 'On the way', 'On the way': 'In Progress', 'In Progress': 'Completed' };
const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

// One page for customer, provider and admin. Buttons shown are only a convenience: the API re-checks everything.
export default function BookingDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [price, setPrice] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const payKey = useRef(newKey()); // same key for retries of the same payment attempt

  const load = useCallback(() => api.get(`/bookings/${id}`).then((r) => { setData(r.data); setPrice((p) => p || r.data.booking.price); }).catch((e) => setError(errMsg(e))), [id]);
  useEffect(() => { load(); }, [load]);
  useSocketEvent('booking:updated', (b) => { if (b._id === id) load(); });

  if (error) return <div className="card text-red-700">{error}</div>;
  if (!data) return <Spinner />;
  const { booking: b, payment } = data;
  const isCustomer = user.role === 'customer';
  const isProvider = user.role === 'provider';
  const mine = isProvider && b.provider?._id === user._id;

  const run = async (fn, okMsg) => {
    setBusy(true);
    try { await fn(); if (okMsg) toast(okMsg, 'success'); await load(); }
    catch (e) { toast(errMsg(e), 'error'); }
    finally { setBusy(false); }
  };
  const setStatus = (status, extra = {}) => run(() => api.patch(`/bookings/${id}/status`, { status, ...extra }), `Status: ${status}`);
  const pay = () => run(async () => {
    const { data: r } = await api.post(`/bookings/${id}/pay`, {}, { headers: { 'Idempotency-Key': payKey.current } });
    if (r.replayed) toast('Payment was already processed. You were not charged twice.', 'info');
    payKey.current = newKey();
  }, 'Payment successful');
  const review = () => run(() => api.post(`/bookings/${id}/review`, { rating, comment }), 'Thanks for your review');

  const canPay = isCustomer && b.paymentStatus === 'unpaid' && !['Requested', 'Cancelled'].includes(b.status) && b.provider;
  const canCancel = (isCustomer && ['Requested', 'Accepted'].includes(b.status)) || (user.role === 'admin' && !['Completed', 'Cancelled'].includes(b.status)) || (mine && ['Accepted', 'On the way'].includes(b.status));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <button onClick={() => navigate(-1)} className="text-sm text-slate-500 hover:text-slate-800">← Back</button>
      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-400">{b.trackingNo}</p>
            <h1 className="text-xl font-bold">{b.serviceName}</h1>
            <p className="text-sm text-slate-500">{b.category}</p>
          </div>
          <div className="flex gap-2"><StatusBadge status={b.paymentStatus} /><StatusBadge status={b.status} /></div>
        </div>
        <div className="my-6"><ProgressSteps status={b.status} /></div>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-400">When</dt><dd className="font-medium">{b.scheduledDate} at {b.slot}</dd></div>
          <div><dt className="text-slate-400">Area</dt><dd className="font-medium">{b.area}</dd></div>
          <div><dt className="text-slate-400">Address</dt><dd className="font-medium">{b.address}</dd></div>
          <div><dt className="text-slate-400">Price</dt><dd className="font-medium">{pkr(b.price)}</dd></div>
          <div><dt className="text-slate-400">Customer</dt><dd className="font-medium">{b.customer?.name}</dd></div>
          <div><dt className="text-slate-400">Provider</dt><dd className="font-medium">{b.provider?.name || 'Waiting for a provider'}</dd></div>
          {b.notes && <div className="sm:col-span-2"><dt className="text-slate-400">Notes</dt><dd>{b.notes}</dd></div>}
        </dl>
      </div>

      {/* Actions */}
      <div className="card space-y-4">
        <h2 className="font-semibold">Actions</h2>
        <div className="flex flex-wrap items-end gap-3">
          {isProvider && b.status === 'Requested' && (
            <>
              <div>
                <label className="label">Your price (PKR)</label>
                <input className="input w-40" type="number" value={price} onChange={(e) => setPrice(e.target.value)} />
                <p className="mt-1 text-xs text-slate-400">Allowed {pkr(b.service?.minPrice)} – {pkr(b.service?.maxPrice)}</p>
              </div>
              <button className="btn-primary" disabled={busy} onClick={() => setStatus('Accepted', { price })}>Accept job</button>
            </>
          )}
          {mine && NEXT[b.status] && <button className="btn-primary" disabled={busy} onClick={() => setStatus(NEXT[b.status])}>Mark “{NEXT[b.status]}”</button>}
          {canCancel && <button className="btn-danger" disabled={busy} onClick={() => window.confirm('Cancel this booking?') && setStatus('Cancelled', { note: `Cancelled by ${user.role}` })}>Cancel booking</button>}
          {canPay && <button className="btn-primary" disabled={busy} onClick={pay}>Pay {pkr(b.price)} from wallet</button>}
          {payment && isCustomer && <Link className="btn-outline" to={`/bookings/${b._id}/receipt`}>View receipt</Link>}
        </div>
        {!isProvider && !canPay && !canCancel && !payment && <p className="text-sm text-slate-500">No actions available right now.</p>}
        {payment && <p className="text-sm text-emerald-700">Paid · receipt {payment.receiptNo}</p>}

        {isCustomer && b.status === 'Completed' && !b.reviewed && (
          <div className="border-t pt-4">
            <p className="label">Rate your provider</p>
            <div className="flex items-center gap-3">
              <select className="input w-24" value={rating} onChange={(e) => setRating(Number(e.target.value))}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}</select>
              <input className="input" placeholder="Comment (optional)" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} />
              <button className="btn-primary" disabled={busy} onClick={review}>Submit</button>
            </div>
          </div>
        )}
        {b.reviewed && <p className="text-sm text-slate-500">You reviewed this booking.</p>}
      </div>

      <div className="card">
        <h2 className="mb-4 font-semibold">Status history <span className="text-xs font-normal text-slate-400">(read-only)</span></h2>
        <Timeline history={b.statusHistory} />
      </div>
    </div>
  );
}
