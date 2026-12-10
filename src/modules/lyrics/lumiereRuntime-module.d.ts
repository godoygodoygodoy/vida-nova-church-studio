declare module "vncs-lumiere-runtime" {
  type Tuning = import("../../shared/ipc/lyrics").LumiereTuning;
  export function mountLumiere(
    host: HTMLDivElement,
    lines: import("./foliaAdapter").FoliaTimedLine[],
    metadata: { title?: string; artist?: string },
    initialTime: number,
    signal: AbortSignal,
    tuning?: Tuning,
    colors?: import("../../shared/ipc/lyrics").ProjectionColors,
  ): Promise<{ initialColors?: import("../../shared/ipc/lyrics").ProjectionColors; render(time: number): void; configure(tuning?: Tuning): void; setColors(colors: import("../../shared/ipc/lyrics").ProjectionColors | undefined, signal: AbortSignal): Promise<void>; destroy(): void }>;
}
