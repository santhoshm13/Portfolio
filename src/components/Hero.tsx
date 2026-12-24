import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Terminal } from 'lucide-react';

export const Hero: React.FC = () => {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const easeCurve: [number, number, number, number] = [0.25, 0.1, 0.25, 1];

  return (
    <section id="portfolio" className="relative min-h-screen w-full flex flex-col justify-between pt-24 sm:pt-28 pb-10 px-6 sm:px-8 md:px-12 max-w-7xl mx-auto overflow-hidden">

      {/* Background atmospheric ambient glows */}
      <div className="absolute top-16 right-0 w-[650px] h-[650px] bg-gradient-to-br from-[#BBCCD7]/10 via-[#646973]/5 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-1/3 -left-40 w-96 h-96 bg-[#646973]/5 rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Top micro metadata header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        viewport={{ once: true, amount: 0.12 }} whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0, ease: easeCurve }}
        className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D7E2EA]/10 pb-5 text-xs sm:text-sm font-mono tracking-widest text-[#D7E2EA]/60 uppercase z-10"
      >
        <div className="flex items-center gap-2">
          <Terminal size={14} className="text-[#D7E2EA]" />
          <span>COMPUTER SCIENCE ENGINEERING • FULL-STACK • ML</span>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span>2025 — 2029</span>
        </div>
      </motion.div>

      {/* Central Hero Content */}
      <div className="my-auto py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 xl:gap-12 items-center">
        {/* Left Column: Heading, Subheading & CTAs */}
        <div className="lg:col-span-6 xl:col-span-6 flex flex-col justify-center z-10 pt-2 lg:pt-4">
          {/* Main Massive Metallic Heading */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            viewport={{ once: true, amount: 0.12 }} whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.08, ease: easeCurve }}
            className="select-none"
          >
            <h1 className="font-kanit font-black tracking-[-0.03em] leading-[0.9] uppercase text-[13vw] sm:text-[11vw] md:text-[8vw] lg:text-[4.4vw] xl:text-[4.6vw]">
              <span className="metallic-text block">I TURN DATA</span>
              <span className="metallic-text block">INTO DECISIONS,</span>
              <span className="metallic-text block">CODE INTO</span>
              <span className="metallic-text block">SOLUTIONS.</span>
            </h1>
          </motion.div>

          {/* Subheading and description */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            viewport={{ once: true, amount: 0.12 }} whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.13, ease: easeCurve }}
            className="mt-6 sm:mt-8 max-w-xl"
          >
            <p className="text-lg sm:text-xl md:text-2xl font-medium tracking-tight text-[#D7E2EA]">
              Full-Stack Developer & Machine Learning Enthusiast
            </p>
            <p className="mt-2.5 text-sm sm:text-base text-[#D7E2EA]/65 font-light leading-relaxed">
              I build practical software, explore machine learning, and turn real-world problems into working products.
            </p>
          </motion.div>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            viewport={{ once: true, amount: 0.12 }} whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.18, ease: easeCurve }}
            className="mt-8 sm:mt-10 flex flex-wrap items-center gap-4 sm:gap-6"
          >
            <button
              onClick={() => scrollToSection('projects')}
              className="group relative inline-flex items-center gap-3 px-7 py-4 bg-[#D7E2EA] text-[#0C0C0C] font-semibold text-xs sm:text-sm tracking-widest uppercase rounded-full hover:bg-white transition-all duration-300 shadow-lg shadow-white/5 active:scale-95 cursor-pointer"
            >
              <span>VIEW MY WORK</span>
              <ArrowUpRight
                size={16}
                className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-300"
              />
            </button>

            <button
              onClick={() => scrollToSection('contact')}
              className="inline-flex items-center gap-3 px-7 py-4 bg-transparent text-[#D7E2EA] border border-[#D7E2EA]/20 font-semibold text-xs sm:text-sm tracking-widest uppercase rounded-full hover:border-[#D7E2EA]/60 hover:bg-white/[0.03] transition-all duration-300 active:scale-95 cursor-pointer"
            >
              <span>CONTACT ME</span>
            </button>
          </motion.div>
        </div>

        {/* Right Column: Frameless Editorial Studio Portrait */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 20 }}
          viewport={{ once: true, amount: 0.12 }} whileInView={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.12, ease: easeCurve }}
          className="lg:col-span-6 xl:col-span-6 flex flex-col items-center lg:items-end justify-center relative w-full"
        >
          {/* Subtle Ambient Radial Backlight behind portrait */}
          <div className="absolute top-[40%] left-1/2 lg:left-[56%] -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[420px] lg:w-[500px] xl:w-[560px] h-[320px] sm:h-[420px] lg:h-[500px] xl:h-[560px] bg-gradient-to-tr from-[#646973]/25 via-[#BBCCD7]/18 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />

          {/* Portrait Container: Frameless editorial blend into #0C0C0C */}
          <div className="relative w-full max-w-[290px] sm:max-w-[360px] md:max-w-[420px] lg:max-w-[460px] xl:max-w-[520px] aspect-[9/11] flex items-end justify-center">
            <img
              src="/santhosh.png"
              alt="Santhosh M"
              className="w-full h-full object-contain object-bottom select-none pointer-events-none drop-shadow-[0_20px_40px_rgba(0,0,0,0.65)]"
            />
            {/* Smooth bottom fade into canvas background */}
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0C0C0C] via-[#0C0C0C]/50 to-transparent pointer-events-none" />
          </div>
        </motion.div>
      </div>

      {/* Hero Bottom Footer / Scroll Indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        viewport={{ once: true, amount: 0.12 }} whileInView={{ opacity: 1 }}
        transition={{ duration: 1, delay: 0, ease: easeCurve }}
        className="pt-5 border-t border-[#D7E2EA]/10 flex items-center justify-between text-xs font-mono tracking-widest text-[#D7E2EA]/50 uppercase z-10"
      >
        <div className="hidden sm:flex items-center gap-3">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>AVAILABLE FOR OPPORTUNITIES</span>
        </div>

        <button
          onClick={() => scrollToSection('about')}
          className="group mx-auto sm:mx-0 flex items-center gap-2 text-[#D7E2EA]/60 hover:text-white transition-colors cursor-pointer"
          aria-label="Scroll to explore"
        >
          <span>SCROLL TO EXPLORE</span>
          <motion.div
            animate={{ y: [0, 5, 0] }}
            transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
          >
            <ArrowDown size={14} className="text-[#D7E2EA]" />
          </motion.div>
        </button>

        <div className="hidden md:flex items-center gap-2">
          <span>BUILD</span>
          <span>•</span>
          <span>LEARN</span>
          <span>•</span>
          <span>SOLVE</span>
        </div>
      </motion.div>
    </section>
  );
};
