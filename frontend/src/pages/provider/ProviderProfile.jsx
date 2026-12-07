import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import api, { errMsg } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { PageHeader, Spinner, StatusBadge, VerifiedBadge } from '../../components/ui';

export default function ProviderProfile() {
  const toast = useToast();
  const [meta, setMeta] = useState(null);
  const [services, setServices] = useState([]);
  const [profile, setProfile] = useState(undefined);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  const load = () => api.get('/providers/me').then((r) => setProfile(r.data.profile));
  useEffect(() => {
    load();
    api.get('/services').then((r) => { setMeta(r.data); setServices(r.data.services); });
  }, []);

  const openDoc = async (i) => {
    try {
      const r = await api.get(`/providers/${profile._id}/documents/${i}`, { responseType: 'blob' });
      window.open(URL.createObjectURL(r.data), '_blank');
    } catch (e) { toast(errMsg(e), 'error'); }
  };

  const onSubmit = async (v) => {
    const fd = new FormData();
    fd.append('serviceId', v.serviceId);
    fd.append('yearsExperience', v.yearsExperience || 0);
    fd.append('bio', v.bio || '');
    [].concat(v.areasServed || []).forEach((a) => fd.append('areasServed', a));
    [v.cnic?.[0], v.cert?.[0]].forEach((file, i) => { if (file) { fd.append('documents', file); fd.append('docTypes', i === 0 ? 'CNIC' : 'Certificate'); } });
    try {
      await api.post('/providers/apply', fd);
      toast('Application submitted for verification', 'success');
      load();
    } catch (e) { toast(errMsg(e), 'error'); }
  };

  if (profile === undefined || !meta) return <Spinner />;
  const locked = profile?.status === 'verified';

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Provider profile" subtitle="Upload your documents so an admin can verify you." />
      {profile && (
        <div className="card mb-6 space-y-2">
          <div className="flex items-center gap-2"><StatusBadge status={profile.status} />{profile.status === 'verified' && <VerifiedBadge />}</div>
          <p className="text-sm">Service: <b>{profile.service?.name}</b> · Areas: {profile.areasServed.join(', ')}</p>
          {profile.rejectionReason && <p className="text-sm text-red-600">Rejected: {profile.rejectionReason}</p>}
          <div className="flex flex-wrap gap-2">
            {profile.documents.map((d, i) => <button key={i} className="btn-outline !py-1 text-xs" onClick={() => openDoc(i)}>{d.type}: {d.originalName}</button>)}
          </div>
        </div>
      )}
      {!locked && (
        <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4">
          <h2 className="font-semibold">{profile ? 'Re-apply / update' : 'Apply as a provider'}</h2>
          <div>
            <label className="label">Service you offer</label>
            <select className="input" defaultValue="" {...register('serviceId', { required: 'Choose a service' })}>
              <option value="">Select…</option>
              {services.map((s) => <option key={s._id} value={s._id}>{s.category} – {s.name}</option>)}
            </select>
            {errors.serviceId && <p className="err">{errors.serviceId.message}</p>}
          </div>
          <div>
            <label className="label">Areas you serve</label>
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
              {meta.areas.map((a) => (
                <label key={a} className="flex items-center gap-2 text-sm"><input type="checkbox" value={a} {...register('areasServed', { validate: (v) => (v && v.length > 0) || 'Pick at least one area' })} /> {a}</label>
              ))}
            </div>
            {errors.areasServed && <p className="err">{errors.areasServed.message}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Years of experience</label><input className="input" type="number" min="0" max="60" {...register('yearsExperience')} /></div>
          </div>
          <div><label className="label">About you</label><textarea rows={3} maxLength={500} className="input" {...register('bio')} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">CNIC (PDF / JPG / PNG, max 5MB)</label>
              <input className="input" type="file" accept=".pdf,.jpg,.jpeg,.png" {...register('cnic', { required: 'CNIC is required' })} />
              {errors.cnic && <p className="err">{errors.cnic.message}</p>}
            </div>
            <div>
              <label className="label">Certificate (optional)</label>
              <input className="input" type="file" accept=".pdf,.jpg,.jpeg,.png" {...register('cert')} />
            </div>
          </div>
          <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Uploading…' : 'Submit for verification'}</button>
        </form>
      )}
    </div>
  );
}
