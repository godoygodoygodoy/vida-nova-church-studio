declare module "vncs-latent-renderer" {
  import type { ComponentType } from "react";
  const renderer: ComponentType<{
    lines: import("./foliaAdapter").FoliaTimedLine[];
    index: number;
    time: number;
    paused: boolean;
  } & import("../../shared/ipc/lyrics").LatentStyle>;
  export default renderer;
}
