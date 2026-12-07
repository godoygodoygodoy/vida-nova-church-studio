declare module "vncs-sonnet-runtime" {
  export type SonnetInstance = { render(time: number): void; destroy(): void };

  export function mountSonnet(
    host: HTMLDivElement,
    lines: import("./foliaAdapter").FoliaTimedLine[],
    metadata: { title?: string; artist?: string },
    initialTime: number,
    signal: AbortSignal,
    fontScale: number,
  ): Promise<SonnetInstance>;
}
