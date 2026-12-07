import { PageHeader, pkr } from '../../components/ui';
import {
  bookingAreas,
  bookingChannels,
  bookingStatuses,
  availabilitySlots,
  customerAreas,
  paymentMethods,
  providerVerification,
  referenceCounts,
  referenceFiles,
  referenceQuality,
  referenceStats,
  reviewRatings,
  serviceCategories,
  servicePrices,
} from '../../data/referenceData';

function Breakdown({ title, rows, color = 'bg-brand-600', total }) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <section className="card">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {total !== undefined && <span className="text-xs text-slate-500">{total.toLocaleString()} records</span>}
      </div>
      <div className="space-y-3">
        {rows.map((row) => (
          <div key={row.label}>
            <div className="mb-1 flex justify-between gap-4 text-sm">
              <span className="text-slate-600">{row.label}</span>
              <span className="font-semibold tabular-nums text-slate-800">{row.count.toLocaleString()}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full ${color}`} style={{ width: `${(row.count / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Metric({ label, value, detail }) {
  return (
    <div className="border-l-2 border-brand-500 pl-4 py-1">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{value}</p>
      {detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}
    </div>
  );
}

export default function AdminReference() {
  const summary = [
    ['Bookings', referenceCounts.bookings],
    ['Customers', referenceCounts.customers],
    ['Providers', referenceCounts.providers],
    ['Payments', referenceCounts.payments],
    ['Available slots', referenceCounts.availability, `Most common: ${referenceStats.busiestSlot} (${referenceStats.busiestSlotCount})`],
    ['Reviews', referenceCounts.reviews],
  ];

  return (
    <>
      <PageHeader title="Reference data" subtitle="A snapshot of the Sahulat data pack; separate from live marketplace activity." />

      <section className="mb-6 grid gap-5 rounded-xl border border-brand-100 bg-brand-50/60 p-5 sm:grid-cols-2 lg:grid-cols-3">
        {summary.map(([label, value, detail]) => <Metric key={label} label={label} value={value.toLocaleString()} detail={detail} />)}
      </section>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card"><p className="text-sm text-slate-500">Service categories</p><p className="mt-1 text-2xl font-bold">{serviceCategories.length}</p><p className="mt-1 text-xs text-slate-500">Across {referenceCounts.services} services</p></div>
        <div className="card"><p className="text-sm text-slate-500">Provider rating</p><p className="mt-1 text-2xl font-bold">{referenceStats.providerAverageRating} / 5</p><p className="mt-1 text-xs text-slate-500">{referenceStats.providerAverageExperience} years average experience</p></div>
        <div className="card"><p className="text-sm text-slate-500">Review rating</p><p className="mt-1 text-2xl font-bold">{referenceStats.reviewAverageRating} / 5</p><p className="mt-1 text-xs text-slate-500">From {referenceCounts.reviews.toLocaleString()} reviews</p></div>
        <div className="card"><p className="text-sm text-slate-500">Payment volume</p><p className="mt-1 text-2xl font-bold">{pkr(referenceStats.paymentVolume)}</p><p className="mt-1 text-xs text-slate-500">{referenceStats.flaggedPayments} flagged rows in reference data</p></div>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Breakdown title="Booking status" rows={bookingStatuses} total={referenceCounts.bookings} />
        <Breakdown title="Booking channel" rows={bookingChannels} color="bg-indigo-500" total={referenceCounts.bookings} />
        <Breakdown title="Bookings by area" rows={bookingAreas} color="bg-amber-500" total={referenceCounts.bookings} />
        <Breakdown title="Payment method" rows={paymentMethods} color="bg-emerald-600" total={referenceCounts.payments} />
        <Breakdown title="Provider verification" rows={providerVerification} color="bg-indigo-500" total={referenceCounts.providers} />
        <Breakdown title="Review ratings" rows={reviewRatings} color="bg-amber-500" total={referenceCounts.reviews} />
        <Breakdown title="Customer area" rows={customerAreas} color="bg-cyan-600" total={referenceCounts.customers} />
        <Breakdown title="Provider availability by time" rows={availabilitySlots} color="bg-violet-600" total={referenceCounts.availability} />
        <Breakdown title="Service categories" rows={serviceCategories} color="bg-sky-600" total={referenceCounts.services} />
      </div>

      <section className="card mb-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-semibold text-slate-900">Service price guide</h2>
            <p className="mt-1 text-sm text-slate-500">Reference ranges from the clean services file.</p>
          </div>
          <span className="text-xs text-slate-500">{referenceCounts.services} services</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b text-xs text-slate-500"><tr><th className="py-2 pr-4 font-medium">Service</th><th className="py-2 pr-4 font-medium">Category</th><th className="py-2 text-right font-medium">Price range</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {servicePrices.map((service) => (
                <tr key={service.name}>
                  <td className="py-2.5 pr-4 font-medium text-slate-800">{service.name}</td>
                  <td className="py-2.5 pr-4 text-slate-500">{service.category}</td>
                  <td className="py-2.5 text-right whitespace-nowrap text-slate-700">{pkr(service.min)} – {pkr(service.max)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card mb-6">
        <div className="mb-4">
          <h2 className="font-semibold text-slate-900">Clean-up comparison</h2>
          <p className="mt-1 text-sm text-slate-500">Messy and clean file counts, with duplicate IDs found during cleanup.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b text-xs text-slate-500"><tr><th className="py-2 pr-4 font-medium">Dataset</th><th className="py-2 pr-4 font-medium">Messy rows</th><th className="py-2 pr-4 font-medium">Clean rows</th><th className="py-2 font-medium">Duplicate IDs</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {referenceQuality.map((item) => (
                <tr key={item.label}>
                  <td className="py-3 pr-4 font-medium">{item.label}</td>
                  <td className="py-3 pr-4 tabular-nums">{item.messy.toLocaleString()}</td>
                  <td className="py-3 pr-4 tabular-nums">{item.clean.toLocaleString()}</td>
                  <td className="py-3 tabular-nums">{item.removed} <span className="text-slate-500">{item.note}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-semibold text-slate-900">Files included</h2>
            <p className="mt-1 text-sm text-slate-500">All supplied clean files, mirrors, lookups, policy topics, and messy comparisons.</p>
          </div>
          <span className="text-xs text-slate-500">{referenceFiles.length} sources</span>
        </div>
        <div className="grid gap-x-8 sm:grid-cols-2">
          {referenceFiles.map((file) => (
            <div key={file.name} className="flex items-center justify-between gap-4 border-b border-slate-100 py-2.5 text-sm">
              <div className="min-w-0"><p className="truncate font-medium text-slate-800">{file.name}</p><p className="text-xs text-slate-500">{file.kind}</p></div>
              <span className="shrink-0 tabular-nums text-slate-600">{file.rows.toLocaleString()}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-500">This screen contains aggregate reference figures only. Customer contact details, payment rows, and free-text support or review messages are not bundled into the frontend.</p>
      </section>
    </>
  );
}
