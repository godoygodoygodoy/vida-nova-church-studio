import { useEffect, useState } from "react";
import type { LyricsSession } from "../../shared/ipc/lyrics";
import { SonnetPreview } from "./SonnetPreview";
import { LumierePreview } from "./LumierePreview";
import { TemperaPreview } from "./TemperaPreview";
import { StillPreview } from "./StillPreview";
import { LatentPreview } from "./LatentPreview";
import "./lyrics.css";

export function SonnetLiveFrame({ session }: { session: LyricsSession }) {
  const [time, setTime] = useState(session.time);
  useEffect(() => {
    const line = session.document.lines[session.index];
    const next = session.document.lines[session.index + 1];
    const end = Math.max(line.startTime, Math.min(line.endTime, (next?.startTime ?? Infinity) - 0.001));
    let frame = 0;
    function tick() {
      const elapsed = session.paused ? 0 : Math.max(0, performance.timeOrigin + performance.now() - session.changedAt) / 1000;
      const position = Math.min(end, session.time + elapsed);
      setTime(position);
      if (session.visualizer !== "still" && !session.paused && position < end) frame = requestAnimationFrame(tick);
    }
    tick();
    return () => cancelAnimationFrame(frame);
  }, [session]);
  if (session.visualizer === "classic") {
    return <LatentPreview style="classic" document={session.document} index={session.index} time={time} paused={session.paused} tuning={session.settings.tuning} />;
  }
  if (session.visualizer === "tilt") {
    return <LatentPreview style="tilt" document={session.document} index={session.index} time={time} paused={session.paused} tuning={session.settings.tuning} />;
  }
  if (session.visualizer === "still") {
    return <StillPreview document={session.document} index={session.index} tuning={session.settings.tuning} />;
  }
  if (session.visualizer === "tempera") {
    return <TemperaPreview document={session.document} time={time} tuning={session.settings.tuning} />;
  }
  return session.visualizer === "lumiere"
    ? <LumierePreview document={session.document} time={time} tuning={session.settings.tuning} />
    : <SonnetPreview document={session.document} time={time} fontScale={session.settings.fontScale} tuning={session.settings.tuning} />;
}
