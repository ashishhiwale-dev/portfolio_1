/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import FactoryExplorerSection from './components/FactoryExplorerSection';
import EngineeringExperience from './components/EngineeringExperience';
import ProjectShowcase from './components/ProjectShowcase';
import TechnologyStack from './components/TechnologyStack';
import ConveyorSimulator from './components/ConveyorSimulator';
import AboutTimelineContact from './components/AboutTimelineContact';

export default function App() {
  return (
    <div className="min-h-screen bg-[#11060D] text-[#F7F2F5]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 bg-[#11060D]/95 backdrop-blur-md border-b border-white/10">
        <div className="h-full max-w-7xl mx-auto px-6 lg:px-10 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#factory"
            className="text-lg font-poster tracking-wider uppercase text-transparent bg-clip-text bg-gradient-to-b from-[#FF8AA8] via-[#F43F5E] to-[#BE123C] whitespace-nowrap shrink-0"
          >
            ASHISH <span className="text-[#FFE600]">H</span>
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-300"
          >
            <a
              href="#factory"
              className="hover:text-[#FFE600] transition-colors whitespace-nowrap shrink-0"
            >
              Factory
            </a>
            <a
              href="#experience"
              className="hover:text-[#FFE600] transition-colors whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
            <a
              href="#projects"
              className="hover:text-[#FFE600] transition-colors whitespace-nowrap shrink-0"
            >
              Projects
            </a>
            <a
              href="#plc-simulator"
              className="hover:text-[#FFE600] transition-colors whitespace-nowrap shrink-0"
            >
              PLC Lab
            </a>
            <a
              href="#profile"
              className="hover:text-[#FFE600] transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <a
              href="#contact"
              className="px-4 py-2 bg-[#FF5733] hover:bg-[#FFE600] text-[#11060D] text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </a>
          </div>
        </div>
      </header>

      <main>
        <FactoryExplorerSection />
        <EngineeringExperience />
        <ProjectShowcase />
        <TechnologyStack />
        <ConveyorSimulator />
        <AboutTimelineContact />
      </main>

      <footer className="border-t border-white/10 py-8 px-6 lg:px-10 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
        <span>ASHISH H · Interactive Digital Twin &amp; Controls Lab</span>
        <span>All PLC &amp; factory signals simulated client-side</span>
      </footer>
    </div>
  );
}
