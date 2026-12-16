"use client";

import { AnimatePresence, motion } from "framer-motion";
import { MAX_ITEMS } from "@/lib/rules";
import { thumb, type CameraPreset, type StudioBox, type StudioItem } from "./types";

// CSS-only 2.5D box used when WebGL is unavailable (or the visitor opts out of 3D).
const VIEWS: Record<CameraPreset, { rotateX: number; rotateZ: number; scale: number; x: number; y: number }> = {
  studio: { rotateX: 56, rotateZ: -24, scale: 0.82, x: -10, y: -10 },
  flatlay: { rotateX: 0, rotateZ: 0, scale: 0.95, x: 0, y: 0 },
  card: { rotateX: 48, rotateZ: -8, scale: 1.55, x: -120, y: -70 },
};

export function Fallback25D({ box, items, preset, cardText }: { box: StudioBox; items: StudioItem[]; preset: CameraPreset; cardText: string }) {
  const v = VIEWS[preset];
  const wallH = 64;
  return (
    <div className="flex h-full w-full items-center justify-center overflow-hidden bg-ivory" style={{ perspective: 1500 }} role="img" aria-label={`Preview: ${box.name} with ${items.length} items`}>
      <motion.div
        className="relative"
        style={{ width: 420, height: 280, transformStyle: "preserve-3d" }}
        animate={{ rotateX: v.rotateX, rotateZ: v.rotateZ, scale: v.scale, x: v.x, y: v.y }}
        transition={{ type: "spring", stiffness: 70, damping: 18 }}
      >
        {/* floor */}
        <div className="absolute inset-0 grid grid-cols-3 grid-rows-2 gap-2 p-3 shadow-[0_40px_60px_-20px_rgba(30,25,22,0.45)]" style={{ background: box.colorHex }}>
          {Array.from({ length: MAX_ITEMS }).map((_, slot) => (
            <div key={slot} className="relative bg-black/5 outline outline-1 outline-white/10">
              <AnimatePresence>
                {items[slot] && (
                  <motion.div
                    key={items[slot].id}
                    className="absolute inset-1 overflow-hidden shadow-[0_12px_18px_-6px_rgba(0,0,0,0.45)]"
                    initial={{ z: 180, opacity: 0, rotate: -8 }}
                    animate={{ z: 14, opacity: 1, rotate: 0 }}
                    exit={{ z: 160, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 160, damping: 14 }}
                    style={{ transformStyle: "preserve-3d" }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={thumb(items[slot].imageUrl, 256)} alt="" className="h-full w-full object-cover" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
        {/* walls */}
        <div className="absolute bottom-0 left-0 w-full origin-bottom" style={{ height: wallH, background: box.colorHex, transform: "rotateX(-90deg)", filter: "brightness(0.85)" }}>
          <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2" style={{ background: box.accentHex }} />
        </div>
        <div className="absolute left-0 top-0 w-full origin-top" style={{ height: wallH, background: box.colorHex, transform: "rotateX(90deg)", filter: "brightness(0.95)" }} />
        <div className="absolute left-0 top-0 h-full origin-left" style={{ width: wallH, background: box.colorHex, transform: "rotateY(-90deg)", filter: "brightness(0.8)" }} />
        <div className="absolute right-0 top-0 h-full origin-right" style={{ width: wallH, background: box.colorHex, transform: "rotateY(90deg)", filter: "brightness(0.75)" }} />
        {/* gift card */}
        <div
          className="absolute flex flex-col items-center justify-center border bg-[#FBF8F3] p-3 text-center shadow-lg"
          style={{ width: 140, height: 96, right: 24, bottom: -112, borderColor: box.accentHex, transform: "translateZ(30px) rotateX(-60deg)" }}
        >
          <p className="font-display text-lg italic leading-none">For you</p>
          <p className="mt-1 line-clamp-3 font-display text-[11px] leading-tight">{cardText || "A little something, chosen with care."}</p>
        </div>
      </motion.div>
    </div>
  );
}
