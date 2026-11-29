export type LyricClockSnapshot = { time: number; delta: number; frame: number };

export class LyricClock {
  private frameId = 0;
  private lastFrame = 0;
  private running = false;
  private pausedAt: number | null = null;
  private offset = 0;

  constructor(
    private readonly readAudioTime: () => number,
    private readonly onFrame: (snapshot: LyricClockSnapshot) => void,
  ) {}

  start() {
    if (this.running) return;
    this.running = true;
    this.lastFrame = 0;
    this.frameId = requestAnimationFrame(this.tick);
  }

  pause() {
    if (!this.running) return;
    this.running = false;
    cancelAnimationFrame(this.frameId);
    this.pausedAt = this.readAudioTime();
  }

  resume() {
    if (this.running) return;
    this.running = true;
    this.lastFrame = 0;
    this.pausedAt = null;
    this.frameId = requestAnimationFrame(this.tick);
  }

  seek(seconds: number) {
    this.offset = Math.max(0, seconds) - this.readAudioTime();
    this.lastFrame = 0;
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.frameId);
    this.lastFrame = 0;
    this.pausedAt = null;
  }

  private tick = (now: number) => {
    if (!this.running) return;
    const audioTime = this.pausedAt ?? this.readAudioTime();
    const time = Math.max(0, audioTime + this.offset);
    const delta = this.lastFrame ? Math.max(0, (now - this.lastFrame) / 1000) : 0;
    this.lastFrame = now;
    this.onFrame({ time, delta, frame: now });
    this.frameId = requestAnimationFrame(this.tick);
  };
}
