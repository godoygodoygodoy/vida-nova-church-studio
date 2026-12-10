declare module "vncs-still-renderer" {
  import type { ComponentType } from "react";
  const renderer: ComponentType<{
    lines: import("./foliaAdapter").FoliaTimedLine[];
    index: number;
    colors?: import("../../shared/ipc/lyrics").ProjectionColors;
    tuning?: import("../../shared/ipc/lyrics").StillTuning;
  }>;
  export default renderer;
}
