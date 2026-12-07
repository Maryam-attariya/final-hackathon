import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useSocketEvent } from '../../context/SocketContext';
import { Empty, PageHeader, Spinner, StatusBadge, pkr } from '../../components/ui';

function JobCard({ b, to }) {
  return (
    <Link to={to} className="card flex flex-wrap items-center justify-between gap-3 hover:border-brand-500">
      <div>
        <p className="text-xs font-semibold text-slate-400">{b.trackingNo}</p>
        <p className="font-semibold">{b.serviceName} · {b.area}</p>
        <p className="text-xs text-slate-500">{b.scheduledDate} {b.slot} · {b.customer?.name}</p>
      </div>
      <div className="flex items-center gap-3"><span className="text-sm font-medium">{pkr(b.price)}</span><StatusBadge status={b.status} /></div>
    </Link>
  );
}

export default function ProviderJobs() {
  const [profile, setProfile] = useState(undefined);
  const [open, setOpen] = useState([]);
  const [mine, setMine] = useState([]);

  const load = useCallback(async () => {
    const p = await api.get('/providers/me');
    setProfile(p.data.profile);
    if (p.data.profile?.status === 'verified') {
      const [o, m] = await Promise.all([api.get('/bookings/open'), api.get('/bookings')]);
      setOpen(o.data.bookings);
      setMine(m.data.bookings);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  useSocketEvent('booking:new', load);      // new-job alert
  useSocketEvent('booking:updated', load);

  if (profile === undefined) return <Spinner />;
  if (!profile) return <Empty>Complete your provider application first. <Link className="font-semibold text-brand-700" to="/provider/profile">Apply now</Link></Empty>;
  if (profile.status !== 'verified') {
    return (
      <div className="card">
        <h1 className="text-lg font-bold">Application {profile.status}</h1>
        <p className="mt-1 text-sm text-slate-600">{profile.status === 'pending' ? 'An admin is reviewing your documents. You will get a notification once verified.' : `Rejected: ${profile.rejectionReason}. Update your documents and apply again.`}</p>
        <Link to="/provider/profile" className="btn-primary mt-4">View application</Link>
      </div>
    );
  }
  const active = mine.filter((b) => !['Completed', 'Cancelled'].includes(b.status));
  const done = mine.filter((b) => ['Completed', 'Cancelled'].includes(b.status));
  return (
    <>
      <PageHeader title="Jobs" subtitle="New requests appear here instantly." />
      <h2 className="mb-2 font-semibold">New requests ({open.length})</h2>
      <div className="mb-8 space-y-3">{open.length === 0 ? <Empty>No open requests in your service and areas.</Empty> : open.map((b) => <JobCard key={b._id} b={b} to={`/provider/jobs/${b._id}`} />)}</div>
      <h2 className="mb-2 font-semibold">My active jobs ({active.length})</h2>
      <div className="mb-8 space-y-3">{active.length === 0 ? <Empty>No active jobs.</Empty> : active.map((b) => <JobCard key={b._id} b={b} to={`/provider/jobs/${b._id}`} />)}</div>
      <h2 className="mb-2 font-semibold">History</h2>
      <div className="space-y-3">{done.length === 0 ? <Empty>Nothing yet.</Empty> : done.map((b) => <JobCard key={b._id} b={b} to={`/provider/jobs/${b._id}`} />)}</div>
    </>
  );
}
