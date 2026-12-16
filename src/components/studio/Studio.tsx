"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Component, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAddToBag } from "@/components/AddToBag";
import { customHamperPrice, formatINR, itemCountError, MAX_ITEMS, MIN_ITEMS } from "@/lib/rules";
import { Fallback25D } from "./Fallback25D";
import { CAMERA_PRESETS, type CameraPreset, type StudioBox, type StudioItem } from "./types";

const Scene3D = dynamic(() => import("./Scene3D"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-xs uppercase tracking-[0.2em] text-taupe">Preparing the studio…</div>,
});

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** If the WebGL scene throws (context lost, driver issue), drop to the CSS fallback. */
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Studio({ boxes, items }: { boxes: StudioBox[]; items: StudioItem[] }) {
  const reduced = useReducedMotion() ?? false;
  const [boxId, setBoxId] = useState(boxes[Math.min(1, boxes.length - 1)]!.id);
  const [selected, setSelected] = useState<string[]>([]);
  const [preset, setPreset] = useState<CameraPreset>("studio");
  const [category, setCategory] = useState<string>("All");
  const [name, setName] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [mode, setMode] = useState<"pending" | "3d" | "css">("pending");
  const { add, pending, error } = useAddToBag();

  useEffect(() => {
    setMode(hasWebGL() ? "3d" : "css");
  }, []);

  const box = boxes.find((b) => b.id === boxId) ?? boxes[0]!;
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const chosen = selected.map((id) => byId.get(id)).filter((x): x is StudioItem => !!x);
  const categories = useMemo(() => ["All", ...Array.from(new Set(items.map((i) => i.category)))], [items]);
  const visible = category === "All" ? items : items.filter((i) => i.category === category);
  const total = customHamperPrice(box.price, chosen.map((c) => c.price));
  const countError = itemCountError(chosen.length);
  const full = chosen.length >= MAX_ITEMS;

  function toggle(id: string) {
    setNotice(null);
    setSelected((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      if (cur.length >= MAX_ITEMS) {
        setNotice(`Your box is full. It holds at most ${MAX_ITEMS} pieces, so remove one to make room.`);
        return cur;
      }
      return [...cur, id];
    });
  }

  function surprise() {
    const pool = [...items].sort(() => Math.random() - 0.5);
    setSelected(pool.slice(0, 4).map((i) => i.id));
    setNotice(null);
  }

  async function addToBag() {
    if (countError) return setNotice(countError);
    const ok = await add({ kind: "CUSTOM", boxTypeId: box.id, itemIds: selected, name: name.trim() || undefined }, "/build");
    if (ok) {
      setSelected([]);
      setName("");
    }
  }

  const cardText = name.trim() ? `${name.trim()}, a hamper composed just for you.` : "";
  const fallback = <Fallback25D box={box} items={chosen} preset={preset} cardText={cardText} />;

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[1.25fr_1fr]">
      {/* Viewport */}
      <div className="lg:sticky lg:top-28 lg:self-start">
        <div className="relative h-[420px] overflow-hidden border border-sand bg-ivory sm:h-[540px]">
          {mode === "3d" ? (
            <SceneBoundary fallback={fallback} onError={() => setMode("css")}>
              <Scene3D box={box} items={chosen} preset={preset} reducedMotion={reduced} cardText={cardText} />
            </SceneBoundary>
          ) : mode === "css" ? (
            fallback
          ) : null}

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
            <div className="pointer-events-auto flex flex-wrap gap-1 bg-alabaster/85 p-1 backdrop-blur" role="group" aria-label="Camera view">
              {CAMERA_PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPreset(p.id)}
                  aria-pressed={preset === p.id}
                  className={`whitespace-nowrap px-2.5 py-1.5 text-[10px] uppercase tracking-[0.16em] transition-colors ${preset === p.id ? "bg-espresso text-alabaster" : "hover:bg-sand"}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setMode((m) => (m === "3d" ? "css" : hasWebGL() ? "3d" : "css"))}
              className="pointer-events-auto whitespace-nowrap bg-alabaster/85 px-3 py-2 text-[10px] uppercase tracking-[0.18em] backdrop-blur hover:bg-sand"
            >
              {mode === "3d" ? "2.5D view" : "3D view"}
            </button>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-alabaster/90 to-transparent p-5">
            <div>
              <p className="eyebrow">{box.name}</p>
              <p className="price mt-1 text-sm" aria-live="polite">
                {chosen.length} / {MAX_ITEMS} slots filled
              </p>
            </div>
            <p className="price font-display text-4xl" aria-live="polite">{formatINR(total)}</p>
          </div>
        </div>
        <ol className="sr-only" aria-live="polite">
          {chosen.map((c, i) => <li key={c.id}>Slot {i + 1}: {c.name}</li>)}
        </ol>
        <p className="mt-3 text-xs text-taupe">Drag to orbit · scroll to zoom. {mode === "css" && "Showing the 2.5D view (WebGL unavailable or turned off)."}</p>
      </div>

      {/* Controls */}
      <div>
        <section aria-labelledby="step-box">
          <p className="eyebrow">Step 1</p>
          <h2 id="step-box" className="mt-1 text-3xl">Choose your box</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Box type">
            {boxes.map((b) => (
              <button
                key={b.id}
                role="radio"
                aria-checked={b.id === box.id}
                onClick={() => setBoxId(b.id)}
                className={`group text-left transition-colors ${b.id === box.id ? "outline outline-2 outline-offset-2 outline-gold" : ""}`}
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-ivory">
                  <Image src={b.imageUrl} alt={b.name} fill sizes="200px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                </div>
                <div className="p-2">
                  <p className="font-display text-lg leading-tight">{b.name}</p>
                  <p className="text-[11px] leading-snug text-taupe">{b.material}</p>
                  <p className="price mt-1 text-sm">{formatINR(b.price)}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-12" aria-labelledby="step-items">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Step 2</p>
              <h2 id="step-items" className="mt-1 text-3xl">Choose {MIN_ITEMS} to {MAX_ITEMS} pieces</h2>
            </div>
            <button onClick={surprise} className="text-xs uppercase tracking-[0.18em] underline underline-offset-4 hover:text-gold">Surprise me</button>
          </div>
          <div className="mt-5 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]" role="tablist" aria-label="Item categories">
            {categories.map((c) => (
              <button
                key={c}
                role="tab"
                aria-selected={category === c}
                onClick={() => setCategory(c)}
                className={`shrink-0 border px-3 py-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors ${category === c ? "border-espresso bg-espresso text-alabaster" : "border-sand hover:border-espresso"}`}
              >
                {c}
              </button>
            ))}
          </div>
          <AnimatePresence>
            {notice && (
              <motion.p role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 border-l-2 border-danger bg-ivory px-4 py-3 text-sm text-danger">
                {notice}
              </motion.p>
            )}
          </AnimatePresence>
          <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {visible.map((it) => {
              const on = selected.includes(it.id);
              const disabled = !on && full;
              return (
                <li key={it.id}>
                  <button
                    onClick={() => toggle(it.id)}
                    aria-pressed={on}
                    aria-disabled={disabled}
                    className={`group block w-full text-left transition-opacity ${disabled ? "opacity-45" : ""}`}
                    title={disabled ? `Box is full (max ${MAX_ITEMS})` : undefined}
                  >
                    <div className={`relative aspect-square overflow-hidden bg-ivory ${on ? "outline outline-2 outline-offset-2 outline-gold" : ""}`}>
                      <Image src={it.imageUrl} alt="" fill sizes="(min-width:1024px) 12vw, 45vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                      <span className={`absolute right-2 top-2 flex h-7 min-w-7 items-center justify-center px-1 text-[11px] ${on ? "bg-gold text-espresso" : "bg-alabaster/90"}`}>
                        {on ? selected.indexOf(it.id) + 1 : "+"}
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] leading-snug">{it.name}</p>
                    <p className="price text-xs text-taupe">{formatINR(it.price)}</p>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="mt-12 card p-7" aria-labelledby="step-review">
          <p className="eyebrow">Step 3</p>
          <h2 id="step-review" className="mt-1 text-3xl">Your hamper</h2>
          <ul className="mt-5 space-y-2 text-sm">
            <li className="flex justify-between"><span>{box.name}</span><span className="price">{formatINR(box.price)}</span></li>
            {chosen.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3">
                <span className="truncate">{c.name}</span>
                <span className="flex shrink-0 items-center gap-3">
                  <span className="price">{formatINR(c.price)}</span>
                  <button onClick={() => toggle(c.id)} className="text-[10px] uppercase tracking-[0.18em] text-taupe hover:text-danger" aria-label={`Remove ${c.name}`}>Remove</button>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-baseline justify-between border-t border-sand pt-5">
            <span className="eyebrow">Total (box + pieces)</span>
            <span className="price font-display text-4xl">{formatINR(total)}</span>
          </div>
          <div className="mt-5">
            <label htmlFor="hamper-name" className="label-luxe">Name this hamper (optional, shown on the card)</label>
            <input id="hamper-name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className="field" placeholder="e.g. Ma's birthday box" />
          </div>
          <p className={`mt-4 text-sm ${countError ? "text-taupe" : "text-gold"}`} aria-live="polite">
            {countError ?? `Ready: ${chosen.length} pieces in the ${box.name}.`}
          </p>
          <button onClick={addToBag} disabled={!!countError || pending} className="btn-primary mt-5 w-full">
            {pending ? "Adding…" : "Add hamper to bag"}
          </button>
          {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
        </section>
      </div>
    </div>
  );
}
