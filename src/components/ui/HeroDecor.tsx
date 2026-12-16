"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

/** A delicate botanical sprig drawn as a silhouette (no raster, ~1KB). */
function Sprig({ className }: { className?: string }) {
  const leaves = [
    { t: 0.12, s: 1, side: 1 }, { t: 0.22, s: 1.1, side: -1 }, { t: 0.34, s: 1.2, side: 1 },
    { t: 0.46, s: 1.15, side: -1 }, { t: 0.58, s: 1.05, side: 1 }, { t: 0.7, s: 0.95, side: -1 },
    { t: 0.8, s: 0.8, side: 1 }, { t: 0.9, s: 0.6, side: -1 },
  ];
  // stem is a gentle curve from (40,400) to (150,20)
  const pt = (t: number) => {
    const x = (1 - t) ** 2 * 40 + 2 * (1 - t) * t * 30 + t ** 2 * 150;
    const y = (1 - t) ** 2 * 400 + 2 * (1 - t) * t * 180 + t ** 2 * 20;
    return [x, y] as const;
  };
  return (
    <svg viewBox="0 0 220 420" className={className} aria-hidden fill="currentColor">
      <path d="M40 400 Q30 180 150 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      {leaves.map(({ t, s, side }, i) => {
        const [x, y] = pt(t);
        const angle = side > 0 ? 35 : -145;
        return (
          <path
            key={i}
            transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`}
            d="M0 0 C 14 -16, 44 -16, 62 0 C 44 14, 14 14, 0 0 Z"
          />
        );
      })}
    </svg>
  );
}

/** Satin ribbon: a gold gradient band with a light sheen line along its crest. */
function Ribbon({ className, d, id, delay = 0 }: { className?: string; d: string; id: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 600 400" className={className} aria-hidden fill="none">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E9D6AE" />
          <stop offset="0.35" stopColor="#C9A45E" />
          <stop offset="0.6" stopColor="#F3E4C2" />
          <stop offset="1" stopColor="#B68D40" />
        </linearGradient>
      </defs>
      <motion.path
        d={d}
        stroke={`url(#${id}-g)`}
        strokeWidth="14"
        strokeLinecap="round"
        initial={reduce ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 0.72 }}
        transition={{ duration: 2.2, delay, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.path
        d={d}
        stroke="#FFF8E8"
        strokeWidth="2"
        strokeLinecap="round"
        initial={reduce ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 0.7 }}
        transition={{ duration: 2.2, delay: delay + 0.15, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

/**
 * Decorative layer for the hero: botanical shadows on the edges and satin ribbons around the showcase.
 * Purely ornamental (aria-hidden, pointer-events none); parallax is disabled for reduced-motion users.
 */
export function HeroDecor() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const slow = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 60]);
  const fast = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -110]);
  const sway = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 6]);

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      {/* warm light pooling behind the showcase */}
      <div className="absolute right-[-10%] top-[-10%] h-[720px] w-[720px] rounded-full bg-[radial-gradient(closest-side,rgba(255,247,230,0.95),rgba(242,231,213,0.5)_55%,transparent)]" />
      <div className="absolute left-[-8%] bottom-[-20%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(233,214,174,0.35),transparent)]" />

      {/* botanical silhouettes, softly blurred like cast shadows */}
      <motion.div style={{ y: slow, rotate: sway }} className="absolute -left-16 top-24 hidden w-[230px] text-[#7A6A4F] opacity-[0.09] blur-[1.5px] md:block">
        <Sprig className="h-auto w-full" />
      </motion.div>
      <motion.div style={{ y: fast }} className="absolute -right-10 bottom-[-40px] w-[200px] rotate-[200deg] text-[#7A6A4F] opacity-[0.08] blur-[2px]">
        <Sprig className="h-auto w-full" />
      </motion.div>
      <motion.div style={{ y: slow }} className="absolute left-[44%] top-[-60px] hidden w-[140px] rotate-[150deg] text-[#8A7A5C] opacity-[0.06] blur-[1px] lg:block">
        <Sprig className="h-auto w-full" />
      </motion.div>

      {/* satin ribbons framing the hero showcase */}
      <motion.div style={{ y: fast }} className="absolute right-[-4%] top-[6%] hidden w-[58%] lg:block">
        <Ribbon id="rb1" delay={0.4} d="M20 330 C 160 250, 210 390, 330 300 S 520 120, 590 60" className="h-auto w-full" />
      </motion.div>
      <motion.div style={{ y: slow }} className="absolute right-[18%] top-[52%] hidden w-[38%] lg:block">
        <Ribbon id="rb2" delay={0.8} d="M10 120 C 140 40, 260 210, 400 130 S 560 80, 590 150" className="h-auto w-full" />
      </motion.div>
    </div>
  );
}
