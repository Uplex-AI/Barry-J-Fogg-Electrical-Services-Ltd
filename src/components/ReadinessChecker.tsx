import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CHECKER_RESULTS, type CheckerPath } from '../shared/checker';

export function ReadinessChecker() {
  const [selected, setSelected] = useState<CheckerPath>('rewire');
  const result = CHECKER_RESULTS.find((item) => item.id === selected) ?? CHECKER_RESULTS[0];

  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#005EC4]">Free sample</p>
        <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#1a1b1f] tracking-tight">
          UK Electrical Safety &amp; EICR / EV Readiness Checker
        </h2>
        <p className="mt-3 text-base text-[#43464d] leading-relaxed">
          Choose the work you are planning. You get the compliance points, the certificate that usually applies, and a checklist for a quotation. Immediate, on this page. Not a quotation.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {CHECKER_RESULTS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === selected}
            onClick={() => setSelected(item.id)}
            className={`rounded-xl border px-3 py-3 text-left text-sm font-semibold transition ${
              item.id === selected ? 'border-[#005EC4] text-[#005EC4] bg-white shadow-sm' : 'border-slate-200 text-[#24292F] bg-[#F5F7FA]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-5 sm:p-6" aria-live="polite">
          <CheckerColumn title="Compliance" items={result.compliance} />
          <CheckerColumn title="Certification usually needed" items={result.certification} />
          <CheckerColumn title="Quote preparation" items={result.checklist} />
          <p className="lg:col-span-3 text-sm text-[#43464d]">
            General guidance only. It is not a certificate or a substitute for a survey.{' '}
            <Link to={result.serviceSlug.startsWith('/') ? result.serviceSlug : `/${result.serviceSlug}`} className="font-semibold text-[#005EC4]">
              Read the service
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}

function CheckerColumn({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3 className="font-display text-lg font-bold text-[#1A2332]">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm text-[#24292F] leading-relaxed">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
