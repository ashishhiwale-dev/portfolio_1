import { useEffect, useState } from 'react';
import { ArrowUpRight, CheckCircle2, X } from 'lucide-react';
import { ENGINEERING_PROJECTS } from '../data/portfolioData';
import { EngineeringProject, ProjectStatus } from '../types/industrial';

export default function ProjectShowcase() {
  const [selectedProject, setSelectedProject] = useState<EngineeringProject | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProject(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const getStatusTextClass = (status: ProjectStatus) => {
    if (status === ProjectStatus.Completed) return 'text-[#34D399]';
    if (status === ProjectStatus.InProgress) return 'text-[#FFE600]';
    return 'text-[#FF5733]';
  };

  return (
    <section
      id="projects"
      className="py-20 lg:py-24 px-6 lg:px-10 max-w-7xl mx-auto border-b border-white/10"
    >
      <div className="mb-12">
        <p className="text-xs font-mono-tabular text-[#34D399] mb-2">
          (N°003) · PROJECTS · LOREM IPSUM
        </p>
        <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-white text-balance">
          Selected Projects &amp;{' '}
          <span className="text-[#FFE600]">Engineering Concepts</span>
        </h2>
        <p className="mt-3 text-sm sm:text-base text-zinc-300 max-w-2xl leading-relaxed">
          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor
          incididunt ut labore et dolore magna aliqua — project slots ready to customize.
        </p>
      </div>

      {/* 2x2 Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {ENGINEERING_PROJECTS.map((project) => (
          <article
            key={project.id}
            className="border border-white/12 bg-[#180812] flex flex-col overflow-hidden hover:border-[#FFE600]/65 transition-colors"
          >
            {/* 4:3 Studio Visual */}
            <div className="aspect-[4/3] w-full bg-[#11060D] border-b border-white/10 overflow-hidden relative">
              {!failedImages[project.id] ? (
                <img
                  src={project.image}
                  alt={project.title}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [project.id]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-engineering-grid flex items-center justify-center p-6 text-center">
                  <span className="text-sm font-medium text-zinc-400">
                    {project.title}
                  </span>
                </div>
              )}
            </div>

            <div className="p-6 flex-1 flex flex-col justify-between gap-5">
              <div>
                {/* Unboxed clean metadata line */}
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-zinc-400 mb-2">
                  <span>Project {project.index}</span>
                  <span aria-hidden="true">·</span>
                  <span>{project.platform}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-semibold ${getStatusTextClass(project.status)}`}>
                    {project.status}
                  </span>
                </div>

                <h3 className="text-xl font-display font-semibold text-white leading-snug">
                  {project.title}
                </h3>
                <p className="mt-2.5 text-sm text-zinc-300 leading-relaxed">
                  {project.summary}
                </p>

                <ul className="mt-4 space-y-1.5">
                  {project.features.slice(0, 3).map((feat, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs text-zinc-400"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] mt-0.5 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
                <span className="text-xs font-mono-tabular text-zinc-400">
                  {project.language}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedProject(project)}
                  className="px-4 py-2 bg-[#2B0E20] hover:bg-[#FF5733] border border-white/15 hover:border-[#FFE600] text-xs font-semibold text-white hover:text-[#11060D] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <span>Inspect Details</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Technical Specification Modal */}
      {selectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedProject.title}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 sm:p-6"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] bg-[#180812] border border-white/15 flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-white/10 bg-[#230B19] flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-zinc-400">
                  <span>Project {selectedProject.index}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedProject.platform}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-semibold ${getStatusTextClass(
                      selectedProject.status
                    )}`}
                  >
                    {selectedProject.status}
                  </span>
                </div>
                <h3 className="mt-1 text-xl font-display font-semibold text-white">
                  {selectedProject.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project details"
                className="p-2 text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar space-y-6 text-sm">
              <p className="text-zinc-300 leading-relaxed">{selectedProject.summary}</p>

              <div>
                <h4 className="text-xs font-medium text-zinc-400 mb-2">
                  Scope &amp; Placeholder Notes
                </h4>
                <ul className="space-y-2">
                  {selectedProject.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2 text-zinc-200 text-xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] mt-0.5 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="text-xs font-medium text-zinc-400 mb-2">
                  Architecture Notes
                </h4>
                <div className="space-y-2">
                  {selectedProject.architectureNotes.map((note, i) => (
                    <p
                      key={i}
                      className="text-xs text-zinc-300 bg-[#12060D] border border-white/10 p-3 leading-relaxed"
                    >
                      {note}
                    </p>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-medium text-zinc-400">
                    {selectedProject.sampleCodeTitle}
                  </h4>
                  <span className="text-[11px] font-mono-tabular text-zinc-500">
                    {selectedProject.language}
                  </span>
                </div>
                <pre className="p-4 bg-[#0D040A] border border-white/10 text-xs font-mono-tabular text-zinc-200 overflow-x-auto leading-relaxed">
                  <code>{selectedProject.sampleCodeSnippet}</code>
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
