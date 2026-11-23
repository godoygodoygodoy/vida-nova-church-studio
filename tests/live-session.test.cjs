const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createLiveSession } = require("../electron/main/live-session");

test("keeps one live position and resets deadlines around manual changes", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let now = 1000;
  const events = [];
  const session = createLiveSession((event) => events.push(event), () => now);
  const slides = [
    { id: "a", transition: "cut", advance: "inherit" },
    { id: "b", transition: "fade", advance: "automatic", duration: 500 },
    { id: "c", transition: "cut", advance: "inherit" },
  ];
  session.start({ slides, title: "Teste", mode: "automatic", interval: 1500 }, 0);
  assert.equal(session.state().deadline, 2500);
  now += 300;
  session.command("pause");
  assert.equal(session.state().deadline, null);
  t.mock.timers.tick(3000);
  assert.equal(session.state().index, 0);
  session.command("next");
  session.command("resume");
  assert.equal(session.state().deadline, 2200);
  now += 900;
  t.mock.timers.tick(900);
  assert.equal(session.state().current.id, "c");
  assert.equal(session.state().previous.id, "b");
  assert.equal(session.state().deadline, null);
  session.command("stop");
  assert.equal(session.state().current, null);
  assert.deepEqual(events.map(({ sequence }) => sequence), [1, 2, 3, 4, 5, 6]);
});
