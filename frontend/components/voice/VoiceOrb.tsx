"use client";

import { useEffect, useRef } from "react";
import type { Speaker } from "./types";

type Props = {
  speaker: Speaker | null;
  getLevel: () => number;
};

type RGB = [number, number, number];

// RGB triplets so we can vary alpha freely.
const COLORS: Record<Speaker | "idle", RGB> = {
  hans: [56, 189, 248], // cyan, matches the logo
  user: [251, 191, 36], // amber
  idle: [56, 189, 248],
};

const BARS = 120;
const TAU = Math.PI * 2;

/**
 * The H.A.N.S. emblem (globe, HUD rings, orbits and light streak) drawn
 * live on a canvas so every part of it can react to the voice.
 */
export function VoiceOrb({ speaker, getLevel }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const speakerRef = useRef(speaker);
  useEffect(() => {
    speakerRef.current = speaker;
  }, [speaker]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const color: RGB = [...COLORS.idle];
    let frame = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const draw = () => {
      const { width: size } = canvas.getBoundingClientRect();
      const c = size / 2;
      const t = reduceMotion ? 0 : performance.now() / 1000;
      const level = getLevel();
      const breathe = (Math.sin(t * 1.4) + 1) * 0.5; // 0..1

      const target = COLORS[speakerRef.current ?? "idle"];
      for (let i = 0; i < 3; i++) color[i] += (target[i] - color[i]) * 0.15;
      const rgba = (a: number) =>
        `rgba(${color[0] | 0}, ${color[1] | 0}, ${color[2] | 0}, ${Math.min(1, a)})`;
      const white = (a: number) => `rgba(235, 248, 255, ${Math.min(1, a)})`;

      const R = size * 0.13; // globe radius; everything else scales from it

      ctx.clearRect(0, 0, size, size);
      ctx.lineCap = "round";

      const ring = (r: number, width: number, style: string, start = 0, end = TAU) => {
        ctx.lineWidth = width;
        ctx.strokeStyle = style;
        ctx.beginPath();
        ctx.arc(c, c, r, start, end);
        ctx.stroke();
      };

      // 1. Ambient glow.
      const glow = ctx.createRadialGradient(c, c, 0, c, c, size * 0.5);
      glow.addColorStop(0, rgba(0.22 + 0.06 * breathe + level * 0.25));
      glow.addColorStop(0.35, rgba(0.06 + level * 0.08));
      glow.addColorStop(1, rgba(0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);

      // 2. Globe: shaded sphere with rotating meridians and parallels.
      const gR = R * (1 + level * 0.06);
      const sphere = ctx.createRadialGradient(c - gR * 0.3, c - gR * 0.35, 0, c, c, gR);
      sphere.addColorStop(0, rgba(0.55 + level * 0.4));
      sphere.addColorStop(0.55, rgba(0.18 + level * 0.2));
      sphere.addColorStop(1, rgba(0.05));
      ctx.fillStyle = sphere;
      ctx.beginPath();
      ctx.arc(c, c, gR, 0, TAU);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(c, c, gR, 0, TAU);
      ctx.clip();
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = rgba(0.25 + level * 0.3);
      for (let i = 0; i < 6; i++) {
        const phase = ((i / 6 + t * 0.05) % 1) * Math.PI;
        const rx = Math.abs(Math.cos(phase)) * gR;
        ctx.beginPath();
        ctx.ellipse(c, c, rx, gR, 0, 0, TAU);
        ctx.stroke();
      }
      for (let i = 1; i < 5; i++) {
        const y = (i / 5) * 2 - 1;
        ctx.beginPath();
        ctx.ellipse(c, c + y * gR, gR * Math.sqrt(1 - y * y), gR * 0.12, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
      ring(gR, 1.2, rgba(0.7 + level * 0.3));

      // 3. Tilted orbit ellipses.
      ctx.lineWidth = 1;
      for (const [rx, ry, tilt, speed] of [
        [3.3, 0.9, -0.12, 0.6],
        [2.9, 1.25, 0.18, -0.4],
      ] as const) {
        ctx.strokeStyle = rgba(0.18 + level * 0.25);
        ctx.beginPath();
        ctx.ellipse(c, c, R * rx, R * ry, tilt, 0, TAU);
        ctx.stroke();
        // A small satellite riding each orbit.
        const a = t * speed;
        const x = R * rx * Math.cos(a);
        const y = R * ry * Math.sin(a);
        ctx.fillStyle = white(0.85);
        ctx.beginPath();
        ctx.arc(
          c + x * Math.cos(tilt) - y * Math.sin(tilt),
          c + x * Math.sin(tilt) + y * Math.cos(tilt),
          1.8,
          0,
          TAU,
        );
        ctx.fill();
      }

      // 4. HUD rings.
      ring(R * 1.35, 1, rgba(0.35));
      // Thick segmented arcs, rotating.
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + t * 0.25;
        ring(R * 1.6, 3 + level * 3, rgba(0.45 + level * 0.5), a, a + 0.9);
      }
      // Dashed ring, counter-rotating.
      ctx.setLineDash([2, 6]);
      ctx.lineDashOffset = -t * 20;
      ring(R * 1.85, 1, rgba(0.4));
      ctx.setLineDash([]);
      // Thin outer ring with a few bright partial arcs.
      ring(R * 2.55, 1, rgba(0.15));
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU - t * 0.12;
        ring(R * 2.55, 2, rgba(0.5 + level * 0.4), a, a + 0.35);
      }

      // 5. Audio bars.
      const r0 = R * 2.0;
      ctx.lineWidth = Math.max(1.5, size / 380);
      ctx.strokeStyle = rgba(0.3 + level * 0.65);
      ctx.shadowColor = rgba(0.9);
      ctx.shadowBlur = 4 + level * 14;
      ctx.beginPath();
      for (let i = 0; i < BARS; i++) {
        const angle = (i / BARS) * TAU + t * 0.1;
        const wobble =
          Math.sin(i * 0.5 + t * 6) * 0.5 +
          Math.sin(i * 1.7 - t * 4.3) * 0.35 +
          Math.sin(i * 0.13 + t * 2) * 0.15;
        const len = R * (0.05 + level * (0.4 + 0.35 * wobble));
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        ctx.moveTo(c + cos * r0, c + sin * r0);
        ctx.lineTo(c + cos * (r0 + len), c + sin * (r0 + len));
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // 6. Horizontal light streak and a faint vertical crosshair.
      const streakA = 0.35 + 0.1 * breathe + level * 0.6;
      const streak = ctx.createLinearGradient(0, 0, size, 0);
      streak.addColorStop(0, rgba(0));
      streak.addColorStop(0.5, white(streakA));
      streak.addColorStop(1, rgba(0));
      ctx.fillStyle = streak;
      ctx.fillRect(0, c - 0.75, size, 1.5);
      const vert = ctx.createLinearGradient(0, c - R * 2.6, 0, c + R * 2.6);
      vert.addColorStop(0, rgba(0));
      vert.addColorStop(0.5, rgba(0.35 + level * 0.3));
      vert.addColorStop(1, rgba(0));
      ctx.fillStyle = vert;
      ctx.fillRect(c - 0.5, c - R * 2.6, 1, R * 5.2);

      // Bright flare where they cross.
      const flareR = R * (0.5 + level * 0.6);
      const flare = ctx.createRadialGradient(c, c, 0, c, c, flareR);
      flare.addColorStop(0, white(0.5 + level * 0.5));
      flare.addColorStop(1, rgba(0));
      ctx.fillStyle = flare;
      ctx.beginPath();
      ctx.arc(c, c, flareR, 0, TAU);
      ctx.fill();

      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [getLevel]);

  return (
    <div className="relative aspect-square w-[min(94vw,58vh)]">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" role="img" aria-label="H.A.N.S. voice activity" />
    </div>
  );
}
