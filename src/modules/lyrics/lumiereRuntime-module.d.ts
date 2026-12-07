declare module "vncs-lumiere-runtime" {
  type Tuning = import("../../shared/ipc/lyrics").LumiereTuning;
  export function mountLumiere(
    host: HTMLDivElement,
    lines: import("./foliaAdapter").FoliaTimedLine[],
    metadata: { title?: string; artist?: string },
    initialTime: number,
    signal: AbortSignal,
    tuning?: Tuning,
  ): Promise<{ render(time: number): void; configure(tuning?: Tuning): void; destroy(): void }>;
}
