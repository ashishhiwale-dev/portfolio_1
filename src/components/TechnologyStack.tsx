import { useState } from 'react';
import { TECH_STACK } from '../data/portfolioData';
import { SkillTier } from '../types/industrial';
import InteractiveRoleStrip from './InteractiveRoleStrip';

type DomainFilter = 'All' | 'Industrial Automation' | 'Industrial Software & Simulation';

export default function TechnologyStack() {
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('All');

  const filtered = TECH_STACK.filter((s) =>
    domainFilter === 'All' ? true : s.domain === domainFilter
  );

  const getTierStyle = (tier: SkillTier) => {
    switch (tier) {
      case SkillTier.Proficient:
        return 'text-[#34D399]';
      case SkillTier.Working:
        return 'text-zinc-200';
      case SkillTier.Learning:
        return 'text-[#FFE600]';
      case SkillTier.Exploring:
        return 'text-[#FF5733]';
    }
  };

  return (
    <section
      id="stack"
      className="py-20 lg:py-24 px-6 lg:px-10 max-w-7xl mx-auto border-b border-white/10"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div>
          <p className="text-xs font-mono-tabular text-[#34D399] mb-2">
            (N°004) · DISCIPLINES &amp; STACK
          </p>
          <h2 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-white text-balance">
            Interactive Stack &amp;{' '}
            <span className="text-[#FFE600]">Role Reveals</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-zinc-300 max-w-2xl leading-relaxed">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit — hover a discipline
            card below to reveal linked software and engineering skills.
          </p>
        </div>

        {/* Interactive Domain Filter Controls */}
        <div
          role="tablist"
          aria-label="Filter technology stack by domain"
          className="inline-flex flex-wrap border border-white/15 bg-[#190812] p-1 gap-1 self-start"
        >
          {(
            ['All', 'Industrial Automation', 'Industrial Software & Simulation'] as DomainFilter[]
          ).map((tab) => {
            const active = domainFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setDomainFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#FFE600] text-[#11060D] font-bold'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Full Interactive Hover-Reveal Role Cards */}
      <div className="mb-8">
        <InteractiveRoleStrip />
      </div>

      {/* Skills Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((skill) => (
          <div
            key={skill.name}
            className="p-5 border border-white/12 bg-[#180812] hover:border-white/30 transition-colors flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between gap-3 text-xs font-mono-tabular mb-1.5">
                <span className="text-zinc-400">{skill.domain}</span>
                <span className={`font-semibold shrink-0 ${getTierStyle(skill.tier)}`}>
                  {skill.tier}
                </span>
              </div>
              <h3 className="text-base font-semibold text-white">{skill.name}</h3>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">{skill.context}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
