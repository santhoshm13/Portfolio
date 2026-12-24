import React, { useState } from 'react';
import { FadeIn } from './FadeIn';
import { GithubIcon, LinkedinIcon, LeetcodeIcon } from './Icons';
import {
  Mail,
  MessageCircle,
  MapPin,
  Check,
  Copy,
  ArrowUpRight,
} from 'lucide-react';

const CONTACT_EMAIL = 'santhoshmohan1323@gmail.com';
const CONTACT_PHONE_DISPLAY = '+91 8438130823';
const MAIL_LINK = `mailto:${CONTACT_EMAIL}`;
const WHATSAPP_LINK = 'https://wa.me/918438130823';

export const Contact: React.FC = () => {
  const [emailCopied, setEmailCopied] = useState(false);
  const [phoneCopied, setPhoneCopied] = useState(false);

  const handleCopyEmail = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(CONTACT_EMAIL).then(() => {
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2500);
    });
  };

  const handleCopyPhone = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(CONTACT_PHONE_DISPLAY).then(() => {
      setPhoneCopied(true);
      setTimeout(() => setPhoneCopied(false), 2500);
    });
  };

  return (
    <section
      id="contact"
      className="relative w-full py-24 sm:py-32 md:py-40 px-6 sm:px-8 md:px-12 max-w-7xl mx-auto"
    >
      {/* Top Header */}
      <FadeIn>
        <div className="flex items-center justify-between border-b border-[#D7E2EA]/10 pb-6 mb-12 sm:mb-16">
          <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#D7E2EA]/50">
            08 // CONNECT & COLLABORATE
          </span>
          <span className="text-xs font-mono uppercase tracking-widest text-[#D7E2EA]/40">
            OPEN TO ROLES
          </span>
        </div>
      </FadeIn>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        {/* Left Column: Dramatic Heading & Pitch */}
        <div className="lg:col-span-7">
          <FadeIn delay={0.1}>
            <h2 className="text-[13vw] sm:text-7xl md:text-8xl lg:text-[8vw] xl:text-[6.5rem] font-black uppercase font-kanit tracking-tighter leading-[0.88] text-[#D7E2EA] mb-8">
              <span className="block">LET'S</span>
              <span className="metallic-text block">BUILD</span>
              <span className="block">SOMETHING.</span>
            </h2>
          </FadeIn>

          <FadeIn delay={0.2}>
            <p className="text-lg sm:text-xl md:text-2xl text-[#D7E2EA]/75 font-light leading-relaxed max-w-xl mb-10">
              Have an idea, opportunity, or project worth building? Let's connect.
            </p>
          </FadeIn>

          <FadeIn delay={0.3}>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href={MAIL_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2.5 px-7 py-4 bg-[#D7E2EA] text-[#0C0C0C] font-semibold text-xs sm:text-sm tracking-widest uppercase rounded-full hover:bg-white transition-all duration-300 shadow-xl shadow-white/5 active:scale-95 cursor-pointer"
              >
                <Mail size={16} />
                <span>EMAIL ME</span>
                <ArrowUpRight size={15} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-300" />
              </a>

              <a
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2.5 px-6 py-4 rounded-full bg-white/[0.04] text-[#D7E2EA] border border-[#D7E2EA]/20 font-semibold text-xs sm:text-sm tracking-widest uppercase hover:border-emerald-400/60 hover:text-emerald-400 hover:bg-white/[0.08] transition-all duration-300 active:scale-95 cursor-pointer"
              >
                <MessageCircle size={16} />
                <span>WHATSAPP</span>
              </a>

              <a
                href="https://linkedin.com/in/santhosh-m-332962381"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-white/[0.04] text-[#D7E2EA] border border-[#D7E2EA]/20 font-semibold text-xs sm:text-sm tracking-widest uppercase hover:border-[#D7E2EA]/60 hover:bg-white/[0.08] transition-all duration-300 active:scale-95 cursor-pointer"
              >
                <LinkedinIcon size={16} />
                <span>LINKEDIN</span>
              </a>

              <a
                href="https://leetcode.com/u/SANTHOSH_M13/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-white/[0.04] text-[#D7E2EA] border border-[#D7E2EA]/20 font-semibold text-xs sm:text-sm tracking-widest uppercase hover:border-[#FFA116]/60 hover:text-[#FFA116] hover:bg-white/[0.08] transition-all duration-300 active:scale-95 cursor-pointer"
              >
                <LeetcodeIcon size={16} />
                <span>LEETCODE</span>
              </a>
            </div>
          </FadeIn>
        </div>

        {/* Right Column: Direct Contact Cards */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Email Card — opens user's mail client in a new tab */}
          <FadeIn delay={0.2} x={20} y={0}>
            <a
              href={MAIL_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-6 sm:p-8 rounded-3xl bg-[#121212] border border-[#D7E2EA]/15 hover:border-[#D7E2EA]/50 transition-all duration-300 block relative overflow-hidden shadow-xl cursor-pointer"
            >
              <div className="flex items-center justify-between gap-3 mb-3 text-xs font-mono text-[#BBCCD7] uppercase tracking-widest">
                <div className="flex items-center gap-2">
                  <Mail size={14} />
                  <span>DIRECT EMAIL</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#D7E2EA]/50 group-hover:text-white transition-colors">
                    <span>OPEN</span>
                    <ArrowUpRight size={12} />
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    aria-label="Copy email address"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] text-[#D7E2EA]/70 hover:text-white border border-[#D7E2EA]/10 transition-colors cursor-pointer"
                  >
                    {emailCopied ? (
                      <>
                        <Check size={12} className="text-emerald-400" />
                        <span className="text-[10px] text-emerald-400">COPIED</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span className="text-[10px]">COPY</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <p className="text-lg sm:text-xl md:text-2xl font-bold font-kanit tracking-tight text-[#D7E2EA] group-hover:text-white break-all transition-colors">
                {CONTACT_EMAIL}
              </p>
            </a>
          </FadeIn>

          {/* Phone / WhatsApp Card — opens WhatsApp app on phone / WhatsApp Web on desktop */}
          <FadeIn delay={0.3} x={20} y={0}>
            <a
              href={WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-6 sm:p-8 rounded-3xl bg-[#121212] border border-[#D7E2EA]/15 hover:border-emerald-400/50 transition-all duration-300 block relative overflow-hidden shadow-xl cursor-pointer"
            >
              <div className="flex items-center justify-between gap-3 mb-3 text-xs font-mono text-[#BBCCD7] uppercase tracking-widest">
                <div className="flex items-center gap-2">
                  <MessageCircle size={14} className="group-hover:text-emerald-400 transition-colors" />
                  <span>PHONE / WHATSAPP</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#D7E2EA]/50 group-hover:text-emerald-400 transition-colors">
                    <span>CHAT</span>
                    <ArrowUpRight size={12} />
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPhone}
                    aria-label="Copy phone number"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] text-[#D7E2EA]/70 hover:text-white border border-[#D7E2EA]/10 transition-colors cursor-pointer"
                  >
                    {phoneCopied ? (
                      <>
                        <Check size={12} className="text-emerald-400" />
                        <span className="text-[10px] text-emerald-400">COPIED</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span className="text-[10px]">COPY</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <p className="text-lg sm:text-xl md:text-2xl font-bold font-kanit tracking-tight text-[#D7E2EA] group-hover:text-white transition-colors">
                {CONTACT_PHONE_DISPLAY}
              </p>
            </a>
          </FadeIn>

          {/* Location & Social Grid */}
          <FadeIn delay={0.4} x={20} y={0}>
            <div className="p-6 sm:p-8 rounded-3xl bg-[#121212] border border-[#D7E2EA]/15 shadow-xl">
              <div className="flex items-center gap-2 text-xs font-mono text-[#BBCCD7] uppercase tracking-widest mb-3">
                <MapPin size={14} />
                <span>LOCATION</span>
              </div>
              <p className="text-lg sm:text-xl font-bold font-kanit uppercase tracking-tight text-[#D7E2EA] mb-6">
                Chennai, Tamil Nadu, India
              </p>

              <div className="pt-4 border-t border-[#D7E2EA]/10 flex flex-wrap items-center gap-3">
                <a
                  href="https://github.com/santhoshm13"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.04] text-xs font-mono uppercase tracking-wider text-[#D7E2EA] hover:text-white hover:bg-white/[0.08] transition-colors border border-[#D7E2EA]/10 cursor-pointer"
                >
                  <GithubIcon size={14} />
                  <span>GITHUB</span>
                </a>

                <a
                  href="https://linkedin.com/in/santhosh-m-332962381"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.04] text-xs font-mono uppercase tracking-wider text-[#D7E2EA] hover:text-white hover:bg-white/[0.08] transition-colors border border-[#D7E2EA]/10 cursor-pointer"
                >
                  <LinkedinIcon size={14} />
                  <span>LINKEDIN</span>
                </a>

                <a
                  href="https://leetcode.com/u/SANTHOSH_M13/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.04] text-xs font-mono uppercase tracking-wider text-[#D7E2EA] hover:text-[#FFA116] hover:bg-white/[0.08] transition-colors border border-[#D7E2EA]/10 cursor-pointer"
                >
                  <LeetcodeIcon size={14} />
                  <span>LEETCODE</span>
                </a>
              </div>
            </div>
          </FadeIn>
        </div>
      </div>
    </section>
  );
};
