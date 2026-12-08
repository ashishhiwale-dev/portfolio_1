import { useState } from 'react';
import { Download, Mail, Copy, Check, FileText, X } from 'lucide-react';
import { ENGINEERING_TIMELINE, generatePlainTextCV } from '../data/portfolioData';

const HOVER_ROLES = [
  { label: 'PLC Programmer', reveals: 'TIA Openness · C++ Developer' },
  { label: 'Controls Architect', reveals: 'PROFINET · Fail-Safe Sequencing' },
  { label: 'Simulation Builder', reveals: 'Three.js · OpenUSD · Virtual Commissioning' },
];

export default function AboutTimelineContact() {
  const [cvModalOpen, setCvModalOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const email = 'contact@example.com';

  const handleDownloadCV = () => {
    const content = generatePlainTextCV();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Portfolio_Placeholder_CV.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <>
      {/* ABOUT & TIMELINE (LOREM PLACEHOLDER) */}
      <section
        id="profile"
        className="py-20 lg:py-24 px-6 lg:px-10 max-w-7xl mx-auto border-b border-white/10"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: About Lorem & Interactive Role List */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-mono-tabular text-[#34D399] mb-2">
                (N°005) · ABOUT · LOREM IPSUM
              </p>
              <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-white text-balance">
                About Placeholder{' '}
                <span className="text-[#FFE600]">Lorem Ipsum</span>
              </h2>
            </div>

            <div className="space-y-4 text-sm sm:text-base text-zinc-300 leading-relaxed">
              <p>
                Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod
                tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim
                veniam, quis nostrud exercitation ullamco laboris.
              </p>
              <p>
                Duis aute irure dolor in reprehenderit in voluptate velit esse cillum
                dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non
                proident, sunt in culpa qui officia.
              </p>
            </div>

            {/* Interactive Hover-to-Reveal Focus List */}
            <div className="border border-white/12 bg-[#180812] p-5">
              <h3 className="text-xs font-mono-tabular text-zinc-400 mb-3">
                INTERACTIVE DISCIPLINES (HOVER TO REVEAL)
              </h3>
              <ul className="space-y-2 text-xs">
                {HOVER_ROLES.map((item, idx) => {
                  const active = hoveredIdx === idx;
                  return (
                    <li
                      key={item.label}
                      tabIndex={0}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onFocus={() => setHoveredIdx(idx)}
                      onBlur={() => setHoveredIdx(null)}
                      onClick={() => setHoveredIdx((prev) => (prev === idx ? null : idx))}
                      className={`p-2.5 border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                        active
                          ? 'border-[#FFE600] bg-[#2D0C20] text-[#FFE600]'
                          : 'border-white/10 bg-[#12060D] text-zinc-200'
                      }`}
                    >
                      <span className="font-semibold">
                        {active ? item.reveals : item.label}
                      </span>
                      <span className="text-[10px] font-mono-tabular text-[#34D399]">
                        {active ? 'ACTIVE' : 'REVEAL'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleDownloadCV}
                className="px-5 py-2.5 bg-[#FFE600] hover:bg-[#FFF04D] text-[#11060D] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Placeholder</span>
              </button>
              <button
                type="button"
                onClick={() => setCvModalOpen(true)}
                className="px-5 py-2.5 bg-[#240D1B] hover:bg-[#321225] border border-white/15 text-white text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#FF5733]" />
                <span>Preview Document</span>
              </button>
            </div>
          </div>

          {/* Right Column: Placeholder Timeline */}
          <div className="lg:col-span-7">
            <h3 className="text-xs font-mono-tabular text-zinc-400 mb-4">
              EXPERIENCE &amp; EDUCATION TIMELINE (PLACEHOLDER)
            </h3>
            <div className="divide-y divide-white/10 border border-white/12 bg-[#180812]">
              {ENGINEERING_TIMELINE.map((entry) => (
                <div key={entry.role} className="p-6 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
                    <span className="text-[#FFE600] font-semibold">{entry.period}</span>
                    <span className="text-zinc-400">
                      {entry.organization} · {entry.location}
                    </span>
                  </div>
                  <h4 className="text-lg font-display font-semibold text-white">
                    {entry.role}
                  </h4>
                  <p className="text-sm text-zinc-300 leading-relaxed">{entry.summary}</p>
                  <ul className="pt-1 space-y-1.5">
                    {entry.highlights.map((hl, idx) => (
                      <li key={idx} className="text-xs text-zinc-400 flex gap-2">
                        <span className="text-[#FF5733] shrink-0">-</span>
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT SECTION (PLACEHOLDER) */}
      <section id="contact" className="py-20 lg:py-24 px-6 lg:px-10 max-w-7xl mx-auto">
        <div className="bg-plum-atmosphere border border-white/15 p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-mono-tabular text-[#34D399]">
              (N°006) · CONTACT · PLACEHOLDER
            </p>
            <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-white text-balance">
              Lorem ipsum dolor sit amet,{' '}
              <span className="text-[#FFE600]">consectetur adipiscing elit.</span>
            </h2>
            <p className="text-sm text-zinc-300 max-w-xl leading-relaxed">
              Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Replace
              this placeholder block with final contact details and social links later.
            </p>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <div className="p-3.5 border border-white/15 bg-[#12060D]/90 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail className="w-4 h-4 text-[#FFE600] shrink-0" />
                <a
                  href={`mailto:${email}`}
                  className="text-sm font-mono-tabular text-white hover:underline truncate"
                >
                  {email}
                </a>
              </div>
              <button
                type="button"
                onClick={handleCopyEmail}
                aria-label="Copy placeholder email address"
                className="px-2.5 py-1 bg-[#250E1B] hover:bg-[#361327] border border-white/15 text-xs text-zinc-200 inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copiedEmail ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#34D399]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCvModalOpen(true)}
                className="px-4 py-2.5 bg-[#240D1B] hover:bg-[#321225] border border-white/15 text-xs font-medium text-white inline-flex items-center justify-between gap-2 cursor-pointer"
              >
                <span>Preview Document</span>
                <FileText className="w-3.5 h-3.5 text-[#FF5733]" />
              </button>
              <button
                type="button"
                onClick={handleDownloadCV}
                className="px-4 py-2.5 bg-[#FFE600] hover:bg-[#FFF04D] text-[#11060D] text-xs font-bold uppercase tracking-wider inline-flex items-center justify-between gap-2 cursor-pointer"
              >
                <span>Download File</span>
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Document Preview Modal */}
      {cvModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Placeholder Document Preview"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 sm:p-6"
          onClick={() => setCvModalOpen(false)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] bg-[#180812] border border-white/15 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/10 bg-[#230B19] flex items-center justify-between gap-4">
              <h3 className="text-base font-display font-semibold text-white">
                Document Preview — Placeholder
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadCV}
                  className="px-3.5 py-1.5 bg-[#FFE600] hover:bg-[#FFF04D] text-[#11060D] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save File</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCvModalOpen(false)}
                  aria-label="Close document preview"
                  className="p-2 text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <pre className="p-6 overflow-y-auto custom-scrollbar text-xs font-mono-tabular text-zinc-200 leading-relaxed whitespace-pre-wrap">
              {generatePlainTextCV()}
            </pre>
          </div>
        </div>
      )}
    </>
  );
}
