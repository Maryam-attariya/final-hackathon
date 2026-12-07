import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg } from '../api/axios';
import { ProgressSteps, Spinner, StatusBadge, fmtDateTime } from '../components/ui';

// Public page opened from the receipt QR code. Shows limited info only (no names, address or prices).
export default function Track() {
  const { trackingNo } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/public/track/${trackingNo}`).then((r) => setData(r.data.tracking)).catch((e) => setError(errMsg(e)));
  }, [trackingNo]);

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <Link to="/" className="mb-6 inline-flex items-center gap-2 font-extrabold text-brand-700">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">S</span> Sahulat
      </Link>
      {error && <div className="card text-red-700">{error}</div>}
      {!data && !error && <Spinner />}
      {data && (
        <div className="card space-y-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">Tracking number</p>
              <p className="text-xl font-bold">{data.trackingNo}</p>
            </div>
            <StatusBadge status={data.status} />
          </div>
          <p className="text-sm text-slate-600">{data.serviceName} · {data.category} · {data.area}<br />Scheduled {data.scheduledDate} at {data.slot}</p>
          <ProgressSteps status={data.status} />
          <ul className="space-y-1 text-sm text-slate-600">
            {data.history.map((h, i) => <li key={i}>• {h.status} <span className="text-slate-400">– {fmtDateTime(h.at)}</span></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
