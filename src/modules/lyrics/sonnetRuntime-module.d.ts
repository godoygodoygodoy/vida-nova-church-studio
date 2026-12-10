declare module "vncs-sonnet-runtime" {
  export type SonnetInstance = {
    initialColors?: import("../../shared/ipc/lyrics").ProjectionColors;
    render(time: number): void;
    configure(tuning?: import("../../shared/ipc/lyrics").SonnetTuning): void;
    setColors(colors: import("../../shared/ipc/lyrics").ProjectionColors | undefined, signal: AbortSignal): Promise<void>;
    destroy(): void;
  };

  export function mountSonnet(
    host: HTMLDivElement,
    lines: import("./foliaAdapter").FoliaTimedLine[],
    metadata: { title?: string; artist?: string },
    initialTime: number,
    signal: AbortSignal,
    fontScale: number,
    tuning?: import("../../shared/ipc/lyrics").SonnetTuning,
    colors?: import("../../shared/ipc/lyrics").ProjectionColors,
  ): Promise<SonnetInstance>;
}
