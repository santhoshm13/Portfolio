import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { projects } from '../data/projects';
import { ProjectCard } from './ProjectCard';

export function Projects() {
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState(1);
  const reduced = useReducedMotion();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const start = useRef<{x: number; y: number} | null>(null);
  const count = projects.length;
  const project = projects[active];
  const next = projects[(active + 1) % count];

  function select(index: number, focus = false) {
    const target = (index + count) % count;
    setDirection(index > active ? 1 : -1);
    setActive(target);
    if (focus) tabs.current[target]?.focus({ preventScroll: true });
  }

  const arrow = 'grid h-11 w-11 place-items-center rounded-full border border-white/25 transition-colors hover:bg-white hover:text-black focus-visible:outline-white';

  return (
    <section id="projects" aria-labelledby="work-heading" className="mx-auto max-w-7xl px-4 sm:px-8 md:px-12 pt-24 pb-16">
      <div className="mb-4 flex items-center justify-between border-b border-white/15 pb-4 font-mono text-xs uppercase tracking-widest text-white/60">
        <span>04 // Featured work</span>
        <span aria-live="polite" aria-atomic="true">
          <span className="sr-only">{project.title} </span>
          <span className="text-white">{project.number}</span> / {String(count).padStart(2, '0')}
        </span>
      </div>
      <div className="mb-5 flex items-center justify-between gap-2">
        <h2 id="work-heading" className="metallic-text text-[10vw] sm:text-7xl lg:text-8xl font-black tracking-tighter leading-none">PROJECTS</h2>
        <div className="flex shrink-0 gap-2">
          <button className={arrow} aria-label="Previous project" onClick={() => select(active - 1)}><ArrowLeft size={20} /></button>
          <button className={arrow} aria-label="Next project" onClick={() => select(active + 1)}><ArrowRight size={20} /></button>
        </div>
      </div>
      <div role="tablist" aria-label="Choose a project" className="mb-5 flex flex-wrap gap-2">
        {projects.map((item, i) => (
          <button
            key={item.number}
            ref={el => { tabs.current[i] = el; }}
            role="tab"
            id={item.id}
            aria-controls="work-panel"
            aria-selected={active === i}
            tabIndex={active === i ? 0 : -1}
            onClick={() => select(i)}
            onKeyDown={event => {
              const keys: Record<string, number> = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: count - 1 };
              if (!(event.key in keys)) return;
              event.preventDefault();
              select(keys[event.key], true);
            }}
            className={`flex items-center justify-center grow gap-2 rounded-full border px-3 min-h-10 text-xs sm:text-sm font-medium transition-colors ${active === i ? 'bg-white text-black border-white' : 'border-white/20 text-white/75 hover:border-white/70 hover:text-white'}`}
          >
            <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ backgroundColor: item.accentColor }} />
            {item.title}
          </button>
        ))}
      </div>
      <div
        role="tabpanel" id="work-panel" aria-labelledby={project.id}
        className="overflow-x-clip scroll-mt-24"
        onTouchStart={event => {
          const touch = event.touches[0];
          start.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
        }}
        onTouchCancel={() => { start.current = null; }}
        onTouchEnd={event => {
          if (!start.current) return;
          const touch = event.changedTouches[0];
          const dx = touch.clientX - start.current.x;
          const dy = touch.clientY - start.current.y;
          start.current = null;
          if (Math.abs(dx) > Math.max(60, Math.abs(dy) * 2)) {
            select(active + (dx < 0 ? 1 : -1));
            if (event.currentTarget.getBoundingClientRect().top < 0)
              event.currentTarget.scrollIntoView({ behavior: 'instant' });
          }
        }}
      >
        <motion.div key={project.number}
          initial={reduced ? false : { opacity: 0, x: direction * 44 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: .36, ease: [.22, 1, .36, 1] }}>
          <ProjectCard project={project} />
        </motion.div>
      </div>
      <button className="group ml-auto mt-5 flex items-center gap-3 py-3 text-sm text-white/80 hover:text-white"
        onClick={() => {
          select(active + 1, true);
          document.getElementById('projects')?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' });
        }}>
        <span className="font-mono text-xs text-white/60">NEXT</span> {next.title}
        <ArrowRight className="motion-safe:transition-transform group-hover:translate-x-1" size={18} />
      </button>
    </section>
  );
}
