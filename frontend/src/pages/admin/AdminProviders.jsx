import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { useSocketEvent } from '../../context/SocketContext';
import { Empty, PageHeader, Spinner, StatusBadge, VerifiedBadge } from '../../components/ui';

export default function AdminProviders() {
  const toast = useToast();
  const [status, setStatus] = useState('pending');
  const [list, setList] = useState(null);

  const load = useCallback(() => api.get('/providers/admin/all', { params: { status } }).then((r) => setList(r.data.profiles)), [status]);
  useEffect(() => { setList(null); load(); }, [load]);
  useSocketEvent('provider:applied', load);

  const openDoc = async (p, i) => {
    try {
      const r = await api.get(`/providers/${p._id}/documents/${i}`, { responseType: 'blob' });
      window.open(URL.createObjectURL(r.data), '_blank');
    } catch (e) { toast(errMsg(e), 'error'); }
  };
  const act = async (p, kind) => {
    let body = {};
    if (kind === 'reject') {
      const reason = window.prompt('Reason for rejection (shown to the provider):');
      if (!reason) return;
      body = { reason };
    }
    try { await api.patch(`/providers/${p._id}/${kind}`, body); toast(kind === 'verify' ? 'Provider verified' : 'Provider rejected', 'success'); load(); }
    catch (e) { toast(errMsg(e), 'error'); }
  };

  return (
    <>
      <PageHeader title="Provider verification" subtitle="Review documents, then verify or reject.">
        {['pending', 'verified', 'rejected'].map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={`rounded-full px-4 py-1.5 text-sm font-medium capitalize ${status === s ? 'bg-brand-600 text-white' : 'bg-white ring-1 ring-slate-200'}`}>{s}</button>
        ))}
      </PageHeader>
      {!list ? <Spinner /> : list.length === 0 ? <Empty>No {status} providers.</Empty> : (
        <div className="space-y-3">
          {list.map((p) => (
            <div key={p._id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 font-semibold">{p.user?.name} {p.status === 'verified' && <VerifiedBadge />}</p>
                  <p className="text-xs text-slate-500">{p.user?.email} · {p.user?.phone}</p>
                  <p className="mt-1 text-sm">{p.service?.category} – {p.service?.name} · {p.yearsExperience} yrs</p>
                  <p className="text-xs text-slate-400">{p.areasServed.join(' · ')}</p>
                  {p.bio && <p className="mt-1 text-sm text-slate-600">{p.bio}</p>}
                </div>
                <StatusBadge status={p.status} />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {p.documents.map((d, i) => <button key={i} className="btn-outline !py-1 text-xs" onClick={() => openDoc(p, i)}>📄 {d.type}: {d.originalName}</button>)}
                <span className="flex-1" />
                {p.status !== 'verified' && <button className="btn-primary" onClick={() => act(p, 'verify')}>Verify</button>}
                {p.status !== 'rejected' && <button className="btn-danger" onClick={() => act(p, 'reject')}>Reject</button>}
              </div>
              {p.rejectionReason && <p className="mt-2 text-xs text-red-600">Reason: {p.rejectionReason}</p>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
