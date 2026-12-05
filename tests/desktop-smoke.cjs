const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { mkdtempSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { resolve } = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");

const profile = process.env.VNCS_TEST_PROFILE || mkdtempSync(resolve(tmpdir(), "vncs-desktop-"));
const electron = process.argv[2] ? resolve(process.argv[2]) : require("electron");
const port = Number(process.env.VNCS_TEST_PORT ?? 19474);
assert.ok(Number.isInteger(port) && port >= 1024 && port < 65536);
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

async function retry(operation) {
  let lastError;
  for (let index = 0; index < 80; index++) {
    try { return await operation(); }
    catch (error) { lastError = error; await delay(100); }
  }
  throw lastError;
}

async function connect(hash) {
  const tab = await retry(async () => {
    const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const result = tabs.find(({ type, url }) => type === "page" && url.endsWith(`/dist/index.html${hash}`));
    assert.ok(result, `Janela ${hash || "do operador"} indisponível`);
    return result;
  });
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await once(socket, "open");
  let id = 0;
  function evaluate(expression) {
    const next = ++id;
    const reply = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Tempo limite de avaliação.")), 5000);
      socket.addEventListener("message", function receive(event) {
        const value = JSON.parse(event.data);
        if (value.id !== next) return;
        clearTimeout(timer);
        socket.removeEventListener("message", receive);
        if (value.error || value.result.exceptionDetails) reject(new Error(JSON.stringify(value)));
        else resolve(value.result.result.value);
      });
    });
    socket.send(JSON.stringify({ id: next, method: "Runtime.evaluate",
      params: { expression, awaitPromise: true, returnByValue: true } }));
    return reply;
  }
  return { evaluate, close: () => socket.close() };
}

async function launch(check) {
  const args = process.argv[2] ? [] : ["."];
  const child = spawn(electron, [...args, `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`], { env, stdio: "ignore" });
  const exited = once(child, "exit");
  const clients = [];
  async function attach(hash = "") {
    const client = await connect(hash);
    clients.push(client);
    return client.evaluate;
  }
  try {
    const evaluate = await attach();
    await retry(async () => assert.equal(await evaluate("!!document.querySelector('.brand-symbol img') && !!window.studio"), true));
    await check(evaluate, attach);
    await evaluate("setTimeout(() => window.close(), 100); true");
    const [code] = await Promise.race([exited, delay(7000, undefined, { ref: false }).then(() => { throw new Error("Janela não encerrou."); })]);
    assert.equal(code, 0);
  } finally {
    for (const client of clients) client.close();
    if (child.exitCode === null && child.signalCode === null) {
      child.kill();
      await exited;
    }
  }
}

async function main() {
  const id = randomUUID();
  const motion = { family: "mask", variant: 2, unit: "block", start: 0, duration: 300, speed: 1,
    stagger: 0, intensity: 1, easing: "out", keyframes: [{ time: 0, value: 0 }, { time: 1, value: 1 }] };
  const slide = {
    id: randomUUID(), text: "Primeiro slide de teste", background: "#141018", color: "#ffffff",
    font: "Arial", size: 72, weight: 600, align: "center", vertical: "center", spacing: 0,
    lineHeight: 1.2, margin: 8, opacity: 1, mediaId: null, advance: "inherit", duration: 5000, transition: "cut",
    motion,
  };
  const document = { version: 1, id, title: "Ensaio isolado", mode: "manual", interval: 5000,
    slides: [slide, { ...slide, id: randomUUID(), text: "Segundo slide de teste" }] };
  await launch(async (evaluate, attach) => {
    assert.equal(await evaluate("typeof require"), "undefined");
    const bible = await evaluate("window.studio.bible.search('João 3:16')");
    assert.ok(bible.ok && bible.value.some((verse) => verse.book === "JOH" && verse.number === "16"));
    const range = await evaluate("window.studio.bible.search('João 3:16-18')");
    assert.deepEqual(range.value.map((verse) => verse.number), ["16", "17", "18"]);
    const displays = await evaluate("window.studio.projection.monitors()");
    assert.ok(displays.ok && displays.value.monitors.length >= 1);
    console.log(`Monitores físicos detectados no ensaio: ${displays.value.monitors.length}`);
    const [operatorDisplay, screenDisplay, stageDisplay] = displays.value.monitors;
    const profile = {
      ...displays.value.profile, operator: operatorDisplay.id, screen: screenDisplay?.id ?? null,
      stage: stageDisplay?.id ?? null, stageBackground: "#102030", stageNext: true,
    };
    assert.equal((await evaluate(`window.studio.projection.configure(${JSON.stringify(profile)})`)).ok, true);
    let videoAsset;
    if (process.env.VNCS_TEST_PROFILE) {
      const media = await evaluate("window.studio.media.list()");
      const asset = media.value.find((item) => item.original_name === "vncs.png");
      assert.ok(asset, "Mídia importada na versão anterior indisponível");
      assert.equal((await evaluate("window.studio.preferences.getDashboard()")).value.showRecentActivity, false);
      document.slides[0].mediaId = asset.id;
      document.slides[0].mediaType = "image";
      videoAsset = media.value.find((item) => item.original_name === process.env.VNCS_TEST_VIDEO);
      if (process.env.VNCS_TEST_VIDEO) {
        assert.ok(videoAsset);
        document.slides[1].mediaId = videoAsset.id;
        document.slides[1].mediaType = "video";
      }
      await evaluate("Array.from(document.querySelectorAll('.nav-item')).find(el=>el.textContent.includes('Biblioteca de mídia')).click()");
      await retry(async () => assert.equal(await evaluate(`(() => {
        const button = Array.from(document.querySelectorAll('.studio-catalog button')).find(el=>el.textContent==='vncs-test.obj');
        button?.click();
        return !!button;
      })()`), true));
      await retry(async () => assert.equal(await evaluate("document.querySelector('[aria-label=\"Prévia do modelo 3D\"]')?.width > 0 && document.querySelector('.studio-record input[type=range]')?.disabled === false"), true));
    }
    assert.equal((await evaluate(`window.studio.presentations.save(${JSON.stringify(document)})`)).ok, true);
    const preset = { id: randomUUID(), name: "Máscara de teste", favorite: true, motion };
    assert.equal((await evaluate(`window.studio.motion.save(${JSON.stringify(preset)})`)).ok, true);
    await evaluate("Array.from(document.querySelectorAll('.nav-item')).find(el=>el.textContent.includes('Motion Studio')).click()");
    await retry(async () => assert.match(await evaluate("document.querySelector('.studio-heading h1')?.textContent"), /Motion Studio/));
    await retry(async () => assert.equal(await evaluate(`(() => {
      const button = Array.from(document.querySelectorAll('.studio-record button')).find(el=>el.textContent===${JSON.stringify(document.title)});
      button?.click();
      return !!button;
    })()`), true));
    await retry(async () => assert.match(await evaluate("document.querySelector('.presentation-editor')?.innerText"), /Keyframes/));
    await evaluate("Array.from(document.querySelectorAll('.studio-heading button')).find(el=>el.textContent==='Light').click()");
    await retry(async () => assert.equal(await evaluate("document.querySelector('.studio-heading h1')?.textContent"), "Apresentações"));
    assert.deepEqual((await evaluate("window.studio.presentations.list()")).value.find((item) => item.id === id).slides[0].motion, motion);
    const song = { id: randomUUID(), title: "Repertório de teste", artist: "VNCS", composer: "",
      key: "", notes: "", mode: "manual", interval: 5000, sections: [
        { id: randomUUID(), name: "Verso", slides: ["Letra do verso de teste"] },
        { id: randomUUID(), name: "Refrão", slides: ["Letra do refrão de teste"] },
      ] };
    const reading = await evaluate(`window.studio.presentations.save(${JSON.stringify({
      ...document, id: randomUUID(), title: "João 3:16 · BLIVRE",
      slides: [{ ...slide, id: randomUUID(), text: bible.value[0].text + "\nBLIVRE" }],
    })})`);
    assert.ok(reading.ok);
    const service = { id: randomUUID(), title: "Culto " + id.slice(0, 8), date: "2099-01-01T10:00", notes: "", items: [
      { id: randomUUID(), name: "Louvor", kind: "Louvor", content: "song", contentId: song.id },
      { id: randomUUID(), name: "Projeção", kind: "Avisos", content: "presentation", contentId: id },
      { id: randomUUID(), name: "Leitura", kind: "Leitura bíblica", content: "bible", contentId: reading.value.id },
    ] };
    assert.equal((await evaluate(`window.studio.songs.save(${JSON.stringify(song)})`)).ok, true);
    assert.equal((await evaluate(`window.studio.services.save(${JSON.stringify(service)})`)).ok, true);
    assert.equal((await evaluate(`window.studio.songs.remove('${song.id}')`)).value, false);
    assert.equal((await evaluate(`window.studio.presentations.remove('${id}')`)).value, false);
    assert.equal((await evaluate(`window.studio.projection.start(${JSON.stringify(id)}, 0)`)).ok, true);
    assert.equal((await evaluate("window.studio.projection.show('screen')")).ok, true);
    assert.equal((await evaluate("window.studio.projection.show('stage')")).ok, true);
    const screen = await attach("#output-screen");
    const stage = await attach("#output-stage");
    for (const output of [screen, stage]) {
      await retry(async () => {
        assert.equal(await output("typeof window.studio"), "undefined");
        assert.equal((await output("window.studioOutput.state()")).value.current.text, slide.text);
        assert.ok((await output("document.body.innerText")).includes(slide.text));
      });
    }
    if (screenDisplay) console.log("Telão aberto na segunda tela detectada. Retorno aberto em janela independente.");
    await screen("setTimeout(() => location.reload(), 100); true");
    await delay(300);
    await retry(async () => {
      assert.equal((await screen("window.studioOutput.state()")).value.current.id, slide.id);
      assert.ok((await screen("document.body.innerText")).includes(slide.text));
    });
    console.log("Telão recuperou o slide atual após recarga, usando a sessão do processo principal.");
    assert.equal(await screen("document.querySelector('.slide-text > div')?.style.clipPath === 'inset(0px 0% 0px 0%)' || Boolean(document.querySelector('.slide-text > div')?.style.clipPath)"), true);
    assert.equal(await stage("Boolean(document.querySelector('.stage-current')) && !document.querySelector('.slide-text')"), true);
    if (document.slides[0].mediaId) await retry(async () => assert.ok(await screen(
      "document.querySelector('.slide-media')?.naturalWidth > 0")));
    assert.equal((await evaluate("window.studio.projection.command('next')")).value.index, 1);
    for (const output of [screen, stage]) {
      await retry(async () => assert.ok((await output("document.body.innerText")).includes("Segundo slide de teste")));
    }
    if (videoAsset) await retry(async () => assert.equal(await screen(
      "document.querySelector('video')?.currentTime > 0 && document.querySelector('video')?.readyState >= 2"), true));
    assert.equal((await evaluate("window.studio.projection.command('previous')")).value.index, 0);
    const timedRun = Number(process.env.VNCS_TEST_LIVE_SECONDS ?? 0);
    if (Number.isFinite(timedRun) && timedRun > 0 && timedRun <= 600) {
      const deadline = Date.now() + timedRun * 1000;
      let changes = 0;
      while (Date.now() < deadline) {
        const next = changes % 2 === 0 ? 1 : 0;
        assert.equal((await evaluate(`window.studio.projection.jump(${next})`)).value.index, next);
        const expected = document.slides[next].text;
        for (const output of [screen, stage]) {
          await retry(async () => assert.equal(await output(
            `(document.querySelector(".live-current .slide-text, .stage-current")?.textContent ?? "") === ${JSON.stringify(expected)}`), true));
        }
        changes++;
        await delay(250);
      }
      console.log(`Ensaio de ${timedRun}s: ${changes} trocas conferidas no telão e no retorno.`);
    }
    assert.equal((await evaluate("window.studio.projection.command('pause')")).value.paused, true);
    assert.equal((await evaluate("window.studio.projection.command('resume')")).value.paused, false);
    const liveSong = await evaluate(`window.studio.projection.startSong('${song.id}', 0)`);
    assert.deepEqual(liveSong.value.sections, [{ name: "Verso", index: 0 }, { name: "Refrão", index: 1 }]);
    assert.equal((await evaluate("window.studio.projection.jump(1)")).value.current.section, "Refrão");
    await retry(async () => assert.match(await stage("document.body.innerText"), /Refrão/));
    assert.ok((await evaluate("window.studio.songs.list()")).value[0].usedAt);
    assert.equal((await evaluate("window.studio.projection.command('stop')")).value.current, null);
    async function click(label, prefix = false) {
      await retry(async () => assert.equal(await evaluate(`(() => {
        const text = ${JSON.stringify(label)};
        const button = Array.from(document.querySelectorAll('button')).find(el => !el.disabled &&
          (${prefix} ? el.textContent.trim().startsWith(text) : el.textContent.trim() === text));
        button?.click();
        return Boolean(button);
      })()`), true));
    }
    async function expectProjection(text) {
      for (const output of [screen, stage]) {
        await retry(async () => assert.equal(await output(
          `document.querySelector(".live-current .slide-text, .stage-current")?.textContent === ${JSON.stringify(text)}`), true));
      }
    }
    await evaluate("Array.from(document.querySelectorAll('.nav-item')).find(el=>el.textContent.includes('Cultos')).click()");
    await click(service.title, true);
    await click("Iniciar programação salva");
    await expectProjection(song.sections[0].slides[0]);
    await click("Próximo item");
    await expectProjection(slide.text);
    await click("Próximo item");
    await expectProjection(reading.value.slides[0].text);
    await click("Encerrar culto");
    await retry(async () => assert.equal((await evaluate("window.studio.projection.state()")).value.current, null));
    console.log("Interface de cultos: louvor, apresentação, leitura bíblica e encerramento verificados nas duas saídas.");
    await evaluate("Array.from(document.querySelectorAll('.nav-item')).find(el=>el.textContent.includes('Apresentações')).click()");
    await click(document.title);
    await evaluate(`(() => {
      const input = document.querySelector(".presentation-editor > label input");
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    })()`);
    await retry(async () => assert.equal(await evaluate(
      `JSON.parse(localStorage.getItem("vncs.presentation.draft.${id}"))?.title`), ""));
  });
  await launch(async (evaluate) => {
    const result = await evaluate("window.studio.presentations.list()");
    assert.ok(result.ok);
    assert.deepEqual(result.value.find((item) => item.id === id).slides, document.slides);
    await evaluate("Array.from(document.querySelectorAll('.nav-item')).find(el=>el.textContent.includes('Apresentações')).click()");
    await retry(async () => assert.equal(await evaluate(`(() => {
      const recovery = Array.from(document.querySelectorAll(".studio-catalog button")).find(el=>el.textContent.includes("Recuperar rascunho"));
      recovery?.click();
      return Boolean(recovery);
    })()`), true));
    await retry(async () => assert.equal(await evaluate("document.querySelector('.presentation-editor > label input')?.value"), ""));
  });
  console.log("Electron: Bíblia offline, persistência e recuperação de rascunho após reinício, telão e retorno sincronizados.");
  console.log(`Perfil de teste: ${profile}`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
