import type { PresentationResult } from "./presentations";

export type MotionFamily = "fade" | "kinetic" | "mask" | "light" | "zoom" | "transform";
export type Easing = "linear" | "in" | "out" | "in-out" | "smooth" | "expo";
export type MotionSpec = {
  family: MotionFamily; variant: number; unit: "block" | "line" | "word";
  start: number; duration: number; speed: number; stagger: number; intensity: number; easing: Easing;
  keyframes: { time: number; value: number }[];
};
export type VisualLayer = {
  id: string; text: string; color: string; x: number; y: number; size: number; motion?: MotionSpec;
  kind?: "text" | "circle" | "rectangle";
};
export type MotionPreset = {
  id: string; name: string; favorite: boolean; motion: MotionSpec;
};
export type MotionApi = {
  list(): Promise<PresentationResult<MotionPreset[]>>;
  save(preset: MotionPreset): Promise<PresentationResult<MotionPreset>>;
  remove(id: string): Promise<PresentationResult<boolean>>;
};
