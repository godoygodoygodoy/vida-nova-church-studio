import type { CSSProperties } from "react";
import type { Easing, MotionFamily, MotionSpec } from "../../shared/ipc/motion";

export const motionNames: Record<MotionFamily, string> = {
  fade: "Fade e Blur", kinetic: "Kinetic Typography", mask: "Mask Reveal",
  light: "Light Effects", zoom: "Zoom e Parallax", transform: "Slide e Transform",
};

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease: Record<Easing, (value: number) => number> = {
  linear: (v) => v, in: (v) => v * v, out: (v) => 1 - (1 - v) ** 2,
  "in-out": (v) => v < .5 ? 2 * v * v : 1 - (-2 * v + 2) ** 2 / 2,
  smooth: (v) => v * v * v * (v * (v * 6 - 15) + 10),
  expo: (v) => v === 0 || v === 1 ? v : 1 - 2 ** (-10 * v),
};

export function motionValue(spec: MotionSpec, elapsed: number, index = 0) {
  const progress = clamp((elapsed - spec.start - index * spec.stagger) * spec.speed / spec.duration);
  const end = spec.keyframes.findIndex((frame) => frame.time >= progress);
  if (end === 0) return spec.keyframes[0].value;
  if (end < 0) return spec.keyframes.at(-1)!.value;
  const a = spec.keyframes[end - 1];
  const b = spec.keyframes[end];
  return a.value + (b.value - a.value) * ease[spec.easing]((progress - a.time) / (b.time - a.time));
}

export function motionStyle(spec: MotionSpec, elapsed: number, index = 0): CSSProperties {
  const value = motionValue(spec, elapsed, index);
  const distance = (1 - value) * spec.intensity;
  switch (spec.family) {
    case "fade":
      return { opacity: spec.variant === 1 ? 1 : value,
        filter: spec.variant === 0 ? undefined : `blur(${distance * 10}px)` };
    case "kinetic":
      return { opacity: value, transform: spec.variant === 1 ? `scale(${1 - distance * .25})` :
        `translate${spec.variant === 2 ? "X" : "Y"}(${distance * 1.5}em)` };
    case "mask": {
      const hidden = (1 - value) * 100;
      return { clipPath: spec.variant === 0 ? `inset(0 ${hidden}% 0 0)` :
        spec.variant === 1 ? `inset(${hidden}% 0 0 0)` : `inset(0 ${hidden / 2}% 0 ${hidden / 2}%)` };
    }
    case "light":
      return { filter: `brightness(${1 + Math.sin(value * Math.PI) * spec.intensity / 2})`,
        textShadow: `0 0 ${Math.sin(value * Math.PI) * spec.intensity * 25}px ${["#ffffff", "#bc84ff", "#8ad5ff"][spec.variant]}` };
    case "zoom":
      return { transform: spec.variant === 0 ? `scale(${1 + distance * .25})` :
        `scale(${1 + distance * .22}) translate${spec.variant === 1 ? "X" : "Y"}(${distance * 5}%)` };
    case "transform":
      return { transform: spec.variant === 2 ? `rotate(${distance * 12}deg)` :
        `translate${spec.variant === 1 ? "Y" : "X"}(${distance * 2}em)`, opacity: value };
  }
}

export function motionEnd(spec: MotionSpec | undefined, text = "") {
  if (!spec) return 0;
  const units = spec.unit === "line" ? text.split("\n").length : spec.unit === "word" ? text.trim().split(/\s+/).length : 1;
  return spec.start + spec.duration / spec.speed + Math.max(0, units - 1) * spec.stagger;
}

export function newMotion(family: MotionFamily = "fade"): MotionSpec {
  return { family, variant: 0, unit: "block", start: 0, duration: 1100, speed: 1, stagger: 65, intensity: 1, easing: "out",
    keyframes: [{ time: 0, value: 0 }, { time: 1, value: 1 }] };
}

export const builtInPresets = [
  { name: "Soft Dissolve", motion: { ...newMotion("fade"), variant: 2, duration: 1500, intensity: .65, easing: "smooth" as const } },
  { name: "Blur In", motion: { ...newMotion("fade"), variant: 1, duration: 1250, intensity: 1.2, easing: "expo" as const } },
  { name: "Word Rise", motion: { ...newMotion("kinetic"), unit: "word" as const, duration: 900, stagger: 85, intensity: .8 } },
  { name: "Line Drift", motion: { ...newMotion("kinetic"), unit: "line" as const, variant: 2, duration: 1300, stagger: 140 } },
  { name: "Center Reveal", motion: { ...newMotion("mask"), variant: 2, duration: 1700, intensity: 1.1, easing: "smooth" as const } },
  { name: "Vertical Wipe", motion: { ...newMotion("mask"), variant: 1, duration: 1200, easing: "in-out" as const } },
  { name: "Purple Bloom", motion: { ...newMotion("light"), variant: 1, duration: 2400, intensity: 1.35, easing: "smooth" as const } },
  { name: "Blue Halo", motion: { ...newMotion("light"), variant: 2, duration: 2100, intensity: 1.1 } },
  { name: "Slow Push", motion: { ...newMotion("zoom"), variant: 0, duration: 2200, intensity: .8, easing: "smooth" as const } },
  { name: "Parallax Drift", motion: { ...newMotion("zoom"), variant: 1, duration: 1900, intensity: .7 } },
  { name: "Cinematic Slide", motion: { ...newMotion("transform"), variant: 0, duration: 1450, intensity: .85, easing: "expo" as const } },
  { name: "Gentle Rotate", motion: { ...newMotion("transform"), variant: 2, duration: 1600, intensity: .45, easing: "smooth" as const } },
];
