const { randomUUID } = require("node:crypto");

function validLyrics(doc) {
  try {
    if (JSON.stringify(doc)?.length > 1_000_000) return false;
  } catch {
    return false;
  }
  const text = (value, max) => typeof value === "string" && value.length <= max;
  const optional = (value, max) => value === undefined || text(value, max);
  const time = (value) => Number.isFinite(value) && value >= 0 && value <= 86400;
  const timed = (item) => item && time(item.startTime) && time(item.endTime) &&
    item.endTime >= item.startTime && text(item.text, 4000);
  return doc?.version === 1 && ["lrc", "enhanced-lrc", "vtt", "ttml", "plain"].includes(doc.sourceFormat) &&
    time(doc.duration) && Number.isFinite(doc.offsetMs) && optional(doc.title, 400) && optional(doc.artist, 400) &&
    Array.isArray(doc.lines) && doc.lines.length > 0 && doc.lines.length <= 500 &&
    doc.lines.some((line) => typeof line?.text === "string" && line.text.trim()) &&
    doc.lines.every((line, index) => timed(line) && text(line.id, 120) && optional(line.translation, 4000) &&
      (!index || line.startTime >= doc.lines[index - 1].startTime) &&
      Array.isArray(line.words) && line.words.length <= 300 && line.words.every((word) =>
        timed(word) && (word.syllables === undefined || Array.isArray(word.syllables) &&
          word.syllables.length <= 80 && word.syllables.every(timed))) &&
      [line.isChorus, line.backgroundVocal].every((value) => value === undefined || typeof value === "boolean")) &&
    new Set(doc.lines.map((line) => line.id)).size === doc.lines.length;
}

function createLyricsSession(broadcast, now = Date.now) {
  let active = null;
  let sequence = 0;
  const state = () => ({ sequence, active });
  function publish(value) {
    active = value;
    sequence++;
    broadcast(state());
    return state();
  }
  function position(session, at) {
    const line = session.document.lines[session.index];
    const next = session.document.lines[session.index + 1];
    const limit = Math.max(line.startTime, Math.min(line.endTime, (next?.startTime ?? Infinity) - 0.001));
    return Math.min(limit, session.time + (session.paused ? 0 : Math.max(0, at - session.changedAt) / 1000));
  }
  function jump(index) {
    if (!active || !active.document.lines[index] || index === active.index) return state();
    return publish({ ...active, index, time: active.document.lines[index].startTime, changedAt: now() });
  }
  function command(action) {
    if (!active) return state();
    if (action === "stop") return publish(null);
    if (action === "next") return jump(active.index + 1);
    if (action === "previous") return jump(active.index - 1);
    if (action === "black") return publish({ ...active, black: !active.black });
    const paused = action === "pause";
    if (paused === active.paused) return state();
    const changedAt = now();
    return publish({ ...active, paused, time: position(active, changedAt), changedAt });
  }
  return {
    state, jump, command,
    tune(tuning, visualizer = "sonnet") {
      if (active?.visualizer === visualizer) publish({ ...active, settings: { ...active.settings, tuning } });
    },
    recolor(visualizer, colors) {
      if (active?.visualizer === visualizer) publish({ ...active, colors });
    },
    switchVisualizer(visualizer, tuning, colors) {
      if (!active || active.visualizer === visualizer) return state();
      return publish({ ...active, visualizer, colors, settings: { ...active.settings, tuning } });
    },
    start(document, index, tuning, visualizer = "sonnet", colors) {
      return publish({ id: randomUUID(), document, index, mode: "manual", time: document.lines[index].startTime,
        changedAt: now(), paused: false, black: false, visualizer, settings: { fontScale: 1, tuning },
        theme: "vncs", colors, metadata: { title: document.title, artist: document.artist } });
    },
  };
}

module.exports = { createLyricsSession, validLyrics };
