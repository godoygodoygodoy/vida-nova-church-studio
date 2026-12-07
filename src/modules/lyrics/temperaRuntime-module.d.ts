declare module "vncs-tempera-runtime" {
  type Tuning = import("../../shared/ipc/lyrics").TemperaTuning;
  export function mountTempera(
    host: HTMLDivElement,
    lines: import("./foliaAdapter").FoliaTimedLine[],
    metadata: { title?: string; artist?: string },
    initialTime: number,
    signal: AbortSignal,
    tuning?: Tuning,
  ): Promise<{ render(time: number): void; configure(tuning?: Tuning): void; destroy(): void }>;
}
