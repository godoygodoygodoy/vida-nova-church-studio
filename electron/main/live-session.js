function createLiveSession(publish, clock = () => performance.timeOrigin + performance.now()) {
  let document;
  let sequence = 0;
  let index = 0;
  let startedAt = 0;
  let deadline = null;
  let remaining = null;
  let paused = false;
  let black = false;
  let previous = null;
  let timer;

  function state() {
    return {
      sequence, title: document?.title ?? "", index, count: document?.slides.length ?? 0,
      current: document?.slides[index] ?? null, next: document?.slides[index + 1] ?? null, previous,
      sections: document?.sections ?? [],
      paused, black, startedAt, deadline,
    };
  }
  function update() {
    sequence++;
    publish(state());
  }
  function duration() {
    if (!document || index >= document.slides.length - 1 || document.mode === "manual") return null;
    const slide = document.slides[index];
    if (document.mode === "automatic") return slide.advance === "automatic" ? slide.duration : document.interval;
    if (slide.advance === "automatic") return slide.duration;
    return null;
  }
  function arm(delay) {
    clearTimeout(timer);
    remaining = delay;
    deadline = paused || delay === null ? null : clock() + delay;
    if (deadline !== null) {
      timer = setTimeout(() => jump(index + 1), delay);
      timer.unref?.();
    }
  }
  function activate(next, from) {
    index = next;
    previous = from;
    startedAt = clock();
    const interval = duration();
    arm(interval === null ? null : interval + (document.slides[index].transition !== "cut" ? 400 : 0));
    update();
  }
  function jump(next) {
    if (!document || next < 0 || next >= document.slides.length || next === index) return;
    activate(next, document.slides[index]);
  }
  function start(publication, selected) {
    if (!publication.slides[selected]) return false;
    const from = state().current;
    document = publication;
    paused = black = false;
    activate(selected, from);
    return true;
  }
  function command(action) {
    switch (action) {
      case "next": jump(index + 1); break;
      case "previous": jump(index - 1); break;
      case "pause":
        if (!document || paused) break;
        paused = true;
        arm(deadline === null ? remaining : Math.max(0, deadline - clock()));
        update();
        break;
      case "resume":
        if (!document || !paused) break;
        paused = false;
        arm(remaining);
        update();
        break;
      case "black": black = !black; update(); break;
      case "stop":
        document = undefined;
        previous = null;
        index = 0;
        paused = black = false;
        arm(null);
        update();
        break;
    }
  }
  return { start, jump, state, command,
    usesMedia: (id) => previous?.mediaId === id || !!document?.slides.some((slide) => slide.mediaId === id) };
}

module.exports = { createLiveSession };
