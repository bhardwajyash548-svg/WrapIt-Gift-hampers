"use client";

import { motion, type HTMLMotionProps } from "framer-motion";

/** Fades and lifts content in as it scrolls into view. Reduced-motion users get an instant render. */
export function Reveal({ delay = 0, y = 28, children, ...rest }: { delay?: number; y?: number } & HTMLMotionProps<"div">) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Splits a headline into words that rise in sequence. */
export function StaggerText({ text, className, as: Tag = "h1" }: { text: string; className?: string; as?: "h1" | "h2" | "p" }) {
  const words = text.split(" ");
  const MotionTag = motion[Tag];
  return (
    <MotionTag className={className} initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.07 } } }} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden align-bottom" aria-hidden>
          <motion.span
            className="inline-block"
            variants={{ hidden: { y: "105%" }, show: { y: 0, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } } }}
          >
            {w}&nbsp;
          </motion.span>
        </span>
      ))}
    </MotionTag>
  );
}
