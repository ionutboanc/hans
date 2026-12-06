"use client";

import { useEffect, useId, useRef, useState, type ReactNode, type SVGProps } from "react";
import type { Speaker } from "./types";

type Props = {
  speaker: Speaker | null;
  getLevel: () => number;
  /** "drawn": custom letterforms modelled on the logo. "font": Michroma. */
  variant?: "drawn" | "font";
};

type RGB = [number, number, number];
type Palette = { core: RGB; glow: RGB; deep: RGB };

// Bright core, saturated glow and a deep shade per speaker; eased between.
const PALETTES: Record<Speaker | "idle", Palette> = {
  hans: { core: [226, 247, 255], glow: [56, 189, 248], deep: [7, 89, 133] },
  user: { core: [255, 245, 218], glow: [251, 191, 36], deep: [146, 64, 14] },
  idle: { core: [226, 247, 255], glow: [56, 189, 248], deep: [7, 89, 133] },
};

// Canvas in viewBox units. (CX, CY) is the orb's centre.
const W = 1300;
const H = 170;
const CX = W / 2;
const CY = H / 2;

/* ---------- Drawn letterforms (cap height 40→160, stroke weight 20) ---------- */

const LETTERS = [
  // H
  "M20 40 H40 V90 H180 V40 H200 V160 H180 V110 H40 V160 H20 Z",
  // A, drawn as a crossbar-less Λ like the logo
  "M270 160 L350 40 H370 L450 160 H427 L360 60 L293 160 Z",
  // N
  "M520 160 V40 H545 L678 128 V40 H700 V160 H675 L542 72 V160 Z",
  // S, squared with rounded turns
  "M950 40 H805 A35 35 0 0 0 805 110 H915 A15 15 0 0 1 915 140 H770 V160 H915 A35 35 0 0 0 915 90 H805 A15 15 0 0 1 805 60 H950 Z",
];
const DOTS = [235, 485, 735, 985];
// Inked bounds of the drawn word, used to centre it on the orb.
const INK = { x0: 20, x1: 996, y0: 40, y1: 160 };
const DRAWN_SCALE = 0.86;
const DRAWN_TRANSFORM = `translate(${CX} ${CY}) scale(${DRAWN_SCALE}) translate(${-(INK.x0 + INK.x1) / 2} ${-(INK.y0 + INK.y1) / 2})`;

function Glyphs() {
  return (
    <>
      {LETTERS.map((d) => (
        <path key={d} d={d} />
      ))}
      {DOTS.map((x) => (
        <circle key={x} cx={x} cy={149} r={11} />
      ))}
    </>
  );
}

/* ---------- Font letterforms ---------- */

const WORD = "H.A.N.S.";
const FONT_SIZE = 122;
const LETTER_SPACING = 8;
const FONT_VAR = "--font-michroma";

/** Inked bounds of the word, so it can be centred ignoring side bearings and trailing spacing. */
function measureOrigin(): { x: number; y: number } | null {
  const family = getComputedStyle(document.documentElement).getPropertyValue(FONT_VAR).trim();
  const ctx = document.createElement("canvas").getContext("2d");
  if (!family || !ctx) return null;
  ctx.font = `${FONT_SIZE}px ${family}`;
  ctx.letterSpacing = `${LETTER_SPACING}px`;
  const m = ctx.measureText(WORD);
  const inkWidth = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const inkHeight = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  return {
    x: CX - inkWidth / 2 + m.actualBoundingBoxLeft,
    y: CY - inkHeight / 2 + m.actualBoundingBoxAscent,
  };
}

/** The H.A.N.S. wordmark, centred on the orb and glowing in the speaker's colour. */
export function VoiceLogo({ speaker, getLevel, variant = "drawn" }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const ref = useRef<HTMLDivElement>(null);
  const speakerRef = useRef(speaker);
  const [origin, setOrigin] = useState({ x: CX - 395, y: CY + 44 });

  useEffect(() => {
    speakerRef.current = speaker;
  }, [speaker]);

  useEffect(() => {
    if (variant !== "font") return;
    let alive = true;
    document.fonts.ready.then(() => {
      const measured = measureOrigin();
      if (alive && measured) setOrigin(measured);
    });
    return () => {
      alive = false;
    };
  }, [variant]);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const current: Palette = {
      core: [...PALETTES.idle.core],
      glow: [...PALETTES.idle.glow],
      deep: [...PALETTES.idle.deep],
    };
    const css = ([r, g, b]: RGB) => `rgb(${r | 0}, ${g | 0}, ${b | 0})`;
    let frame = 0;

    const tick = () => {
      const el = ref.current;
      if (el) {
        const t = reduceMotion ? 0 : performance.now() / 1000;
        const level = getLevel();
        const target = PALETTES[speakerRef.current ?? "idle"];
        for (const key of ["core", "glow", "deep"] as const) {
          for (let i = 0; i < 3; i++) current[key][i] += (target[key][i] - current[key][i]) * 0.12;
        }
        const breathe = (Math.sin(t * 1.4) + 1) * 0.5;
        el.style.setProperty("--wm-core", css(current.core));
        el.style.setProperty("--wm-glow", css(current.glow));
        el.style.setProperty("--wm-deep", css(current.deep));
        el.style.setProperty("--wm-glow-o", String(0.35 + breathe * 0.08 + level * 0.3));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [getLevel]);

  const url = (name: string) => `url(#${id}-${name})`;

  const filters = (
    <>
      <linearGradient id={`${id}-sweep`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.5" stopColor="#fff" stopOpacity="0.45" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <filter id={`${id}-halo`} x="-20%" y="-80%" width="140%" height="260%">
        <feGaussianBlur stdDeviation="14" />
      </filter>
      <filter id={`${id}-outer`} x="-20%" y="-80%" width="140%" height="260%">
        <feGaussianBlur stdDeviation="10" />
      </filter>
      <filter id={`${id}-inner`} x="-10%" y="-40%" width="120%" height="180%">
        <feGaussianBlur stdDeviation="2.5" />
      </filter>
    </>
  );

  const brackets = (
    <>
      <g style={{ stroke: "var(--wm-glow)" }} strokeWidth="1.2" fill="none" opacity="0.45">
        <path d={`M60 ${CY} H140 M140 ${CY - 22} V${CY + 22} M150 ${CY - 14} V${CY + 14}`} />
        <path d={`M${W - 60} ${CY} H${W - 140} M${W - 140} ${CY - 22} V${CY + 22} M${W - 150} ${CY - 14} V${CY + 14}`} />
      </g>
      <g style={{ fill: "var(--wm-core)" }} opacity="0.7">
        <path d={`M42 ${CY} l6 -6 l6 6 l-6 6 z`} />
        <path d={`M${W - 42} ${CY} l-6 -6 l-6 6 l6 6 z`} />
      </g>
    </>
  );

  return (
    <div ref={ref} className="mx-auto w-[92%]">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" role="img" aria-label="H.A.N.S.">
        {variant === "drawn" ? (
          <DrawnWordmark id={id} url={url} filters={filters} brackets={brackets} />
        ) : (
          <FontWordmark id={id} url={url} filters={filters} brackets={brackets} origin={origin} />
        )}
      </svg>
    </div>
  );
}

type LayerProps = {
  id: string;
  url: (name: string) => string;
  filters: ReactNode;
  brackets: ReactNode;
};

/** Beveled-glass letterforms modelled on the logo. All layers share the glyph coordinate system. */
function DrawnWordmark({ id, url, filters, brackets }: LayerProps) {
  const glyphs = (props: SVGProps<SVGGElement>) => (
    <g {...props}>
      <Glyphs />
    </g>
  );

  return (
    <>
      <defs>
        {filters}
        <linearGradient id={`${id}-body`} x1="0" y1="40" x2="0" y2="160" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: "var(--wm-core)" }} />
          <stop offset="0.46" style={{ stopColor: "var(--wm-glow)" }} />
          <stop offset="0.52" style={{ stopColor: "var(--wm-deep)" }} />
          <stop offset="1" style={{ stopColor: "var(--wm-glow)" }} stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="40" x2="0" y2="160" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <Glyphs />
        </clipPath>
      </defs>

      {brackets}

      <g transform={DRAWN_TRANSFORM}>
        {/* Dark halo for contrast against the bright globe. */}
        {glyphs({ fill: "#01060d", stroke: "#01060d", strokeWidth: 20, opacity: 0.85, filter: url("halo") })}
        {/* Wide glow pulsing with the voice, then a tight one. */}
        {glyphs({ style: { fill: "var(--wm-glow)", stroke: "var(--wm-glow)", opacity: "var(--wm-glow-o)" }, strokeWidth: 6, filter: url("outer") })}
        {glyphs({ style: { fill: "var(--wm-glow)" }, opacity: 0.55, filter: url("inner") })}
        {/* Glass body. */}
        {glyphs({ fill: url("body") })}
        {/* Inner bevel: a dark band just inside each edge. */}
        <g clipPath={url("clip")}>
          {glyphs({ fill: "none", style: { stroke: "var(--wm-deep)" }, strokeOpacity: 0.85, strokeWidth: 8 })}
          {/* Top-down sheen. */}
          <rect x="0" y="40" width="1010" height="120" fill={url("shine")} />
          {/* Occasional light sweep. */}
          <rect className="wm-sweep" x="-260" y="0" width="200" height="200" fill={url("sweep")} transform="skewX(-20)" />
        </g>
        {/* Crisp bright edge. */}
        {glyphs({ fill: "none", style: { stroke: "var(--wm-core)" }, strokeWidth: 1.2, strokeOpacity: 0.85 })}
      </g>
    </>
  );
}

/** Michroma-based wordmark, centred by measuring the inked text. */
function FontWordmark({ id, url, filters, brackets, origin }: LayerProps & { origin: { x: number; y: number } }) {
  const text = ({ style, ...props }: SVGProps<SVGTextElement>) => (
    <text
      x={origin.x}
      y={origin.y}
      fontSize={FONT_SIZE}
      letterSpacing={LETTER_SPACING}
      style={{ fontFamily: `var(${FONT_VAR}), sans-serif`, ...style }}
      {...props}
    >
      {WORD}
    </text>
  );

  return (
    <>
      <defs>
        {filters}
        <clipPath id={`${id}-clip`}>{text({ stroke: "#000", strokeWidth: 2.5 })}</clipPath>
      </defs>

      {brackets}

      {text({ fill: "#01060d", stroke: "#01060d", strokeWidth: 18, opacity: 0.85, filter: url("halo") })}
      {text({ style: { fill: "var(--wm-glow)", stroke: "var(--wm-glow)", opacity: "var(--wm-glow-o)" }, strokeWidth: 6, filter: url("outer") })}
      {text({ style: { fill: "var(--wm-glow)", stroke: "var(--wm-glow)" }, strokeWidth: 4, filter: url("inner") })}
      {/* Michroma has a single light weight, so stroke to thicken. */}
      {text({ style: { fill: "var(--wm-core)", stroke: "var(--wm-core)" }, strokeWidth: 2.5, strokeLinejoin: "round" })}
      <g clipPath={url("clip")}>
        <rect className="wm-sweep" x="-260" y="0" width="200" height={H} fill={url("sweep")} transform="skewX(-20)" />
      </g>
    </>
  );
}
