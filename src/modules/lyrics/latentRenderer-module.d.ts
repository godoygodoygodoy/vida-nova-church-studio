declare module "vncs-latent-renderer" {
  import type { ComponentType } from "react";
  const renderer: ComponentType<{
    lines: import("./foliaAdapter").FoliaTimedLine[];
    index: number;
    time: number;
    paused: boolean;
    tuning?: import("../../shared/ipc/lyrics").ClassicTuning;
  }>;
  export default renderer;
}
