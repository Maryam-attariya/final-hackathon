import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import api, { errMsg } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { Spinner, Stars, VerifiedBadge, pkr } from '../../components/ui';

const today = () => new Date().toISOString().slice(0, 10);

export default function BookService() {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [service, setService] = useState(null);
  const [meta, setMeta] = useState({ areas: [], slots: [] });
  const [providers, setProviders] = useState([]);
  const [providerId, setProviderId] = useState('');
  const [freeSlots, setFreeSlots] = useState(null);
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({ defaultValues: { scheduledDate: today() } });
  const area = watch('area');
  const date = watch('scheduledDate');

  useEffect(() => {
    api.get('/services').then((r) => {
      setMeta({ areas: r.data.areas, slots: r.data.slots });
      setService(r.data.services.find((s) => s._id === serviceId) || false);
    });
  }, [serviceId]);

  useEffect(() => {
    if (!service) return;
    api.get('/providers', { params: { serviceId, area } }).then((r) => setProviders(r.data.providers));
    setProviderId('');
  }, [service, serviceId, area]);

  useEffect(() => {
    setValue('slot', '');
    if (!providerId || !date) { setFreeSlots(null); return; }
    api.get(`/providers/${providerId}/slots`, { params: { date } }).then((r) => setFreeSlots(r.data.slots));
  }, [providerId, date, setValue]);

  const onSubmit = async (v) => {
    try {
      const { data } = await api.post('/bookings', { serviceId, area: v.area, address: v.address, scheduledDate: v.scheduledDate, slot: v.slot, notes: v.notes, providerId: providerId || undefined });
      toast(`Booked! Tracking ${data.booking.trackingNo}`, 'success');
      navigate(`/bookings/${data.booking._id}`);
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  };

  if (service === null) return <Spinner />;
  if (service === false) return <p>Service not found.</p>;
  const slotOptions = freeSlots || meta.slots;

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 lg:col-span-3">
        <div>
          <h1 className="text-xl font-bold">Book {service.name}</h1>
          <p className="text-sm text-slate-500">{service.category} · typical price {pkr(service.minPrice)} – {pkr(service.maxPrice)}. The provider confirms the final price when accepting.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Area</label>
            <select className="input" {...register('area', { required: 'Choose an area' })}>
              <option value="">Select…</option>
              {meta.areas.map((a) => <option key={a}>{a}</option>)}
            </select>
            {errors.area && <p className="err">{errors.area.message}</p>}
          </div>
          <div>
            <label className="label">Date</label>
            <input className="input" type="date" min={today()} {...register('scheduledDate', { required: 'Pick a date' })} />
            {errors.scheduledDate && <p className="err">{errors.scheduledDate.message}</p>}
          </div>
        </div>
        <div>
          <label className="label">Time slot {freeSlots && <span className="font-normal text-slate-400">(free slots of the chosen provider)</span>}</label>
          <select className="input" {...register('slot', { required: 'Choose a slot' })}>
            <option value="">Select…</option>
            {slotOptions.map((s) => <option key={s}>{s}</option>)}
          </select>
          {errors.slot && <p className="err">{errors.slot.message}</p>}
          {freeSlots && freeSlots.length === 0 && <p className="err">This provider has no free slots on that date.</p>}
        </div>
        <div>
          <label className="label">Full address</label>
          <input className="input" placeholder="House / flat, street, landmark" {...register('address', { required: 'Address is required', minLength: { value: 8, message: 'Please add more detail' } })} />
          {errors.address && <p className="err">{errors.address.message}</p>}
        </div>
        <div>
          <label className="label">Notes (optional)</label>
          <textarea rows={3} className="input" {...register('notes', { maxLength: { value: 500, message: 'Max 500 characters' } })} />
        </div>
        <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Booking…' : providerId ? 'Book selected provider' : 'Request – any verified provider'}</button>
      </form>

      <aside className="space-y-3 lg:col-span-2">
        <h2 className="font-semibold">Choose a provider <span className="text-sm font-normal text-slate-400">(optional)</span></h2>
        <p className="text-xs text-slate-500">Leave empty and every matching verified provider in your area is alerted; the first to accept gets the job.</p>
        {providers.length === 0 && <p className="rounded-lg border border-dashed p-4 text-sm text-slate-500">No verified providers listed{area ? ` for ${area}` : ''} yet.</p>}
        {providers.map((p) => (
          <button type="button" key={p._id} onClick={() => setProviderId(providerId === p.userId ? '' : p.userId)}
            className={`card block w-full text-left transition ${providerId === p.userId ? 'border-brand-600 ring-2 ring-brand-100' : 'hover:border-slate-400'}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{p.name}</span><VerifiedBadge />
            </div>
            <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
              <Stars value={p.ratingAvg} count={p.ratingCount} /> <span>{p.yearsExperience} yrs exp.</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">{p.areasServed.join(' · ')}</p>
          </button>
        ))}
      </aside>
    </div>
  );
}
