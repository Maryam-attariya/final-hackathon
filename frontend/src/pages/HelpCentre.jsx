import { PageHeader } from '../components/ui';
import { helpTopics } from '../data/referenceData';

export default function HelpCentre() {
  return (
    <>
      <PageHeader title="Help centre" subtitle="Answers about bookings, payments, cancellations, and safety." />
      <div className="mx-auto max-w-3xl space-y-3">
        {helpTopics.map((topic) => (
          <details key={topic.title} className="group rounded-xl border border-slate-200 bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
              <span>{topic.title}</span>
              <span aria-hidden="true" className="text-lg text-brand-700 transition-transform group-open:rotate-45">+</span>
            </summary>
            <ul className="space-y-2 border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
              {topic.items.map((item) => <li key={item} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />{item}</li>)}
            </ul>
          </details>
        ))}
        <p className="px-1 pt-2 text-xs text-slate-500">Human support is available from 9am to 9pm. Urgent safety issues are escalated right away.</p>
      </div>
    </>
  );
}
