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
  function request(method, params) {
    const next = ++id;
    const reply = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Tempo limite de avaliação.")), 5000);
      socket.addEventListener("message", function receive(event) {
        const value = JSON.parse(event.data);
        if (value.id !== next) return;
        clearTimeout(timer);
        socket.removeEventListener("message", receive);
        if (value.error || value.result.exceptionDetails) reject(new Error(JSON.stringify(value)));
        else resolve(value.result);
      });
    });
    socket.send(JSON.stringify({ id: next, method, params }));
    return reply;
  }
  async function evaluate(expression) {
    const response = await request("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    return response.result.value;
  }
  evaluate.capture = async (clip) => (await request("Page.captureScreenshot", { format: "png", clip })).data;
  evaluate.colorScheme = (value) => request("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-color-scheme", value }],
  });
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
  const appearance = { mode: "dark", palette: ["#FEF1D7", "#DCB794", "#24809D", "#202F44"] };
  const classicTuning = { enableWordRotation: false, breathingFloatMultiplier: 0.5, wordSpacing: 1.4 };
  const projectionColors = { backgroundColor: "#181108", primaryColor: "#FFF2D8", secondaryColor: "#E5C9A2", accentColor: "#F6AE4A" };
  const projectionPalette = { active: projectionColors, saved: [{ name: "Culto de teste", colors: projectionColors }] };
  const tiltTuning = { splitProbability: 0.2, tiltStyleProbability: 0.8, colorScheme: "accentAll" };
  const stillTuning = { lyricsFontScale: 1.25, subtitleFontScale: 1.35, hideTranslationSubtitle: false };
  const temperaTuning = { cameraIntensity: 0.45, glyphMotion: 1.4, showCornerMarks: false, enableTransitions: false };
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
    await evaluate.colorScheme("light");
    await retry(async () => assert.deepEqual(await evaluate("Promise.all([document.querySelector('.operator-shell').dataset.theme, matchMedia('(prefers-color-scheme: dark)').matches, window.studio.preferences.getAppearance()])"), ["light", false, { ok: true, value: null }]));
    await evaluate.colorScheme("dark");
    await retry(async () => assert.equal(await evaluate("document.querySelector('.operator-shell').dataset.theme"), "dark"));
    assert.equal((await evaluate("window.studio.preferences.saveAppearance({mode:'dark',palette:['red']})")).code, "INVALID_ARGUMENT");
    await evaluate("Array.from(document.querySelectorAll('.nav-item')).find(el => el.textContent.includes('Configurações')).click()");
    await retry(async () => assert.ok(await evaluate("!!document.querySelector('.appearance-settings')")));
    await evaluate("Array.from(document.querySelectorAll('.appearance-modes label')).find(el => el.textContent.includes('Superfícies em azul')).querySelector('input').click()");
    await evaluate.colorScheme("light");
    await retry(async () => assert.equal(await evaluate("document.querySelector('.operator-shell').dataset.theme"), "dark"));
    await retry(async () => assert.ok(await evaluate("!!document.querySelector('.vncs-picker button')")));
    await evaluate("document.querySelector('.vncs-picker button').click()");
    await retry(async () => assert.equal(await evaluate("document.activeElement.getAttribute('aria-selected')"), "true"));
    await evaluate("document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
    await retry(async () => assert.equal(await evaluate("document.activeElement.getAttribute('aria-expanded')"), "false"));
    await evaluate("document.querySelector('.appearance-color:last-child summary').click()");
    const enterHex = (color) => evaluate(`(() => {
      const input = document.querySelector('.appearance-color:last-child input');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(color)});
      input.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await enterHex("#XYZ");
    await retry(async () => assert.equal(await evaluate("document.querySelector('.appearance-color:last-child input').getAttribute('aria-invalid')"), "true"));
    await enterHex(appearance.palette[3]);
    await evaluate("document.querySelector('.appearance-actions button').click()");
    await retry(async () => assert.deepEqual((await evaluate("window.studio.preferences.getAppearance()")).value, appearance));
    await evaluate("Array.from(document.querySelectorAll('.nav-item')).find(el => el.textContent.includes('Lyrics Studio')).click()");
    await retry(async () => assert.equal(await evaluate(`(() => {
      const button = [...document.querySelectorAll('.lyrics-mode-picker button')].find(el => el.textContent === 'Sonnet (Folia)');
      button?.click();
      return !!button;
    })()`), true));
    await retry(async () => assert.equal(await evaluate(
      "document.querySelector('[data-sonnet-status=ready] canvas')?.width > 0"
    ), true));
    const sonnetClip = await evaluate(`(() => {
      const canvas = document.querySelector('.sonnet-preview canvas');
      canvas.scrollIntoView({ block: 'center' });
      const { left, top, width, height } = canvas.getBoundingClientRect();
      return { x: left + scrollX + 20, y: scrollY + Math.max(0, top + 20), width: width - 40, height: Math.min(220, height - 40), scale: 1 };
    })()`);
    const firstSonnetFrame = await evaluate.capture(sonnetClip);
    await evaluate("document.querySelector('.lyrics-manual-transport button:last-child').click()");
    await retry(async () => assert.match(await evaluate("document.querySelector('.lyrics-manual-transport span').textContent"), /2 \/ 4/));
    await retry(async () => assert.notEqual(await evaluate.capture(sonnetClip), firstSonnetFrame));
    await evaluate("document.querySelector('.lyrics-manual-transport button:first-child').click()");
    await retry(async () => assert.match(await evaluate("document.querySelector('.lyrics-manual-transport span').textContent"), /1 \/ 4/));
    await evaluate("document.querySelector('.lyrics-transport .vncs-picker > button').click()");
    await retry(async () => assert.ok(await evaluate("!!document.querySelector('.lyrics-transport [role=option][data-value=\"3\"]')")));
    await evaluate("document.querySelector('.lyrics-transport [role=option][data-value=\"3\"]').click()");
    await retry(async () => assert.match(await evaluate("document.querySelector('.lyrics-manual-transport span').textContent"), /4 \/ 4/));
    await evaluate(`(() => {
      const frame = document.querySelector('.lyrics-preview-frame');
      Object.assign(frame.style, { width: '640px', height: '360px', minHeight: '0', boxSizing: 'content-box' });
      const input = document.querySelector('input[accept^=".lrc,"]');
      const data = new DataTransfer();
      const lyrics = Array.from({ length: 160 }, (_, index) =>
        '[' + Math.floor(index / 15) + ':' + String(index * 4 % 60).padStart(2, '0') + '.00]Linha de teste ' + (index + 1)
      ).join('\\n');
      data.items.add(new File([lyrics], 'ensaio.lrc'));
      input.files = data.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await retry(async () => assert.equal(await evaluate(`(() => {
      const button = document.querySelector('.lyrics-import-preview button');
      button?.click();
      return !!button;
    })()`), true));
    await retry(async () => assert.equal(await evaluate(`(() => {
      const canvas = document.querySelector('[data-sonnet-status=ready] canvas');
      return canvas?.clientWidth === 640 && canvas.clientHeight === 360 &&
        document.querySelector('.lyrics-transport .vncs-picker')?.dataset.optionCount === '161';
    })()`), true));
    await evaluate("document.querySelector('.lyrics-mode-picker button:first-child').click()");
    await retry(async () => assert.equal(await evaluate("!!document.querySelector('.sonnet-preview')"), false));
    await evaluate(`(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return type.startsWith('webgl') ? null : getContext.call(this, type, ...args);
      };
      window.restoreSonnetTestContext = () => { HTMLCanvasElement.prototype.getContext = getContext; };
      document.querySelector('.lyrics-mode-picker button:last-child').click();
    })()`);
    try {
      await retry(async () => assert.equal(await evaluate(
        "!!document.querySelector('[data-sonnet-status=error] [role=alert]')"
      ), true));
    } finally {
      await evaluate("window.restoreSonnetTestContext(); delete window.restoreSonnetTestContext");
    }
    const bible = await evaluate("window.studio.bible.search('João 3:16')");
    assert.ok(bible.ok && bible.value.some((verse) => verse.book === "JOH" && verse.number === "16"));
    await evaluate("Array.from(document.querySelectorAll('.nav-item')).find(el => el.textContent.trim().endsWith('Bíblia')).click()");
    await retry(async () => assert.equal(await evaluate("!!document.querySelector('.bible-reading-flow .bible-verse-inline')"), true));
    await evaluate("document.querySelector('.bible-reading-flow .bible-verse-inline').click()");
    await retry(async () => assert.equal(await evaluate("document.querySelector('.bible-verse-inline').getAttribute('aria-pressed')"), "true"));
    await evaluate("Array.from(document.querySelectorAll('.nav-item')).find(el => el.textContent.includes('Biblioteca de músicas')).click()");
    await retry(async () => assert.equal(await evaluate("!!document.querySelector('[aria-label=\"Músicas locais\"]')"), true));
    await evaluate("Array.from(document.querySelectorAll('.song-view-picker button')).find(el => el.textContent === 'Pesquisa online').click()");
    await retry(async () => assert.equal(await evaluate("!!document.querySelector('[aria-label=\"Pesquisa de metadados\"]')"), true));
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
    await retry(async () => assert.ok(await evaluate("document.querySelector('[data-sonnet-status=ready] canvas')?.width > 0")));
    assert.equal((await evaluate("window.studio.lyrics.saveSonnetTuning({ cameraIntensity: 50 })")).code, "INVALID_ARGUMENT");
    const tuning = { cameraIntensity: 0.4, typographyMotion: 1.5, mgDensity: 0.6, enableTransitions: false };
    assert.deepEqual((await evaluate(`window.studio.lyrics.saveSonnetTuning(${JSON.stringify(tuning)})`)).value, tuning);
    assert.deepEqual((await evaluate("window.studio.lyrics.getSonnetTuning()")).value, tuning);
    await evaluate("document.querySelector('.projection-palette summary').click()");
    await evaluate("Array.from(document.querySelectorAll('.projection-palette .appearance-palettes button')).find(el => el.textContent === 'Âmbar').click()");
    await evaluate(`(() => {
      const input = document.querySelector('.projection-palette-actions input');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "Culto de teste");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    })()`);
    await evaluate("Array.from(document.querySelectorAll('.projection-palette-actions button')).find(el => el.textContent === 'Salvar combinação').click()");
    await retry(async () => assert.deepEqual((await evaluate("window.studio.lyrics.getProjectionPalette('sonnet')")).value, projectionPalette));
    assert.deepEqual((await evaluate("window.studio.preferences.getAppearance()")).value, appearance);
    await evaluate("document.querySelector('.projection-palette summary').click()");
    await evaluate("document.querySelector('[aria-label=\"Renderizador original\"] button:nth-child(2)').click()");
    await retry(async () => assert.ok(await evaluate("document.querySelector('[data-lumiere-status=ready] canvas')?.width > 0")));
    const lumiereClip = await evaluate(`(() => {
      const canvas = document.querySelector('[data-lumiere-status=ready] canvas');
      canvas.scrollIntoView({ block: 'center' });
      const rect = canvas.getBoundingClientRect();
      return {x: rect.x + scrollX + 30, y: rect.y + scrollY + 20, width: rect.width - 60, height: Math.min(240, rect.height - 40), scale: 1};
    })()`);
    const lumiereFrame = await evaluate.capture(lumiereClip);
    await evaluate("Array.from(document.querySelectorAll('button')).find(el => el.textContent === 'Reproduzir trecho na prévia').click()");
    await retry(async () => assert.notEqual(await evaluate.capture(lumiereClip), lumiereFrame));
    assert.equal((await evaluate("window.studio.lyrics.saveLumiereTuning({lightIntensity: 0})")).code, "INVALID_ARGUMENT");
    const lumiereTuning = { lightIntensity: 1.7, fogDensity: 0.2, darkField: 0.4 };
    assert.deepEqual((await evaluate(`window.studio.lyrics.saveLumiereTuning(${JSON.stringify(lumiereTuning)})`)).value, lumiereTuning);
    assert.deepEqual((await evaluate("window.studio.lyrics.getLumiereTuning()")).value, lumiereTuning);
    await evaluate("document.querySelector('[aria-label=\"Renderizador original\"] button:nth-child(3)').click()");
    await retry(async () => assert.ok(await evaluate("document.querySelector('[data-tempera-status=ready] canvas')?.width > 0")));
    const temperaClip = await evaluate(`(() => {
      const canvas = document.querySelector('[data-tempera-status=ready] canvas');
      canvas.scrollIntoView({ block: 'center' });
      const rect = canvas.getBoundingClientRect();
      return {x: rect.x + scrollX + 30, y: rect.y + scrollY + 20, width: rect.width - 60, height: Math.min(240, rect.height - 40), scale: 1};
    })()`);
    const temperaFrame = await evaluate.capture(temperaClip);
    await evaluate("Array.from(document.querySelectorAll('button')).find(el => el.textContent === 'Reproduzir trecho na prévia').click()");
    await retry(async () => assert.notEqual(await evaluate.capture(temperaClip), temperaFrame));
    assert.equal((await evaluate("window.studio.lyrics.saveTemperaTuning({ glyphMotion: 9 })")).code, "INVALID_ARGUMENT");
    assert.deepEqual((await evaluate(`window.studio.lyrics.saveTemperaTuning(${JSON.stringify(temperaTuning)})`)).value, temperaTuning);
    assert.deepEqual((await evaluate("window.studio.lyrics.getTemperaTuning()")).value, temperaTuning);
    await evaluate("document.querySelector('[aria-label=\"Renderizador original\"] button:nth-child(4)').click()");
    await retry(async () => assert.equal(await evaluate(`(() => {
      const shell = document.querySelector('[data-folia-still]')?.shadowRoot.querySelector('.visualizer-still');
      return !!shell && getComputedStyle(shell).display === 'flex' &&
        getComputedStyle(shell.querySelector('.leading-tight')).fontSize === '40px';
    })()`), true));
    await evaluate("Array.from(document.querySelectorAll('button')).find(button => button.textContent === 'Próximo verso').click()");
    await retry(async () => assert.match(await evaluate(
      "document.querySelector('[data-folia-still]')?.shadowRoot.querySelector('.leading-tight')?.textContent"
    ), /Tua luz/));
    await evaluate("document.querySelector('[aria-label=\"Renderizador original\"] button:nth-child(5)').click()");
    const classicCanvas = "!!document.querySelector('[data-folia-classic]')?.shadowRoot.querySelector('canvas')?.getContext('webgl2')";
    await retry(async () => assert.equal(await evaluate(classicCanvas), true));
    await retry(async () => assert.equal(await evaluate("document.querySelector('[data-folia-classic]')?.shadowRoot.textContent.includes('Tua')"), true));
    const classicClip = await evaluate(`(() => {
      const host = document.querySelector('[data-folia-classic]');
      host.scrollIntoView({ block: 'center' });
      const { x, y, width, height } = host.getBoundingClientRect();
      return { x: x + scrollX + 50, y: y + scrollY + 30, width: width - 100, height: Math.min(height - 60, 200), scale: 1 };
    })()`);
    const classicFrame = await evaluate.capture(classicClip);
    await evaluate("Array.from(document.querySelectorAll('button')).find(el => el.textContent === 'Reproduzir trecho na prévia').click()");
    await retry(async () => assert.notEqual(await evaluate.capture(classicClip), classicFrame));
    assert.ok((await evaluate(`window.studio.lyrics.saveClassicTuning(${JSON.stringify(classicTuning)})`)).ok);
    await evaluate("document.querySelector('[aria-label=\"Renderizador original\"] button:nth-child(6)').click()");
    const tiltCanvas = "!!document.querySelector('[data-folia-tilt]')?.shadowRoot.querySelector('canvas')?.getContext('webgl2')";
    await retry(async () => assert.equal(await evaluate(tiltCanvas), true));
    assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-folia-tilt]')).fontSynthesisStyle"), "auto");
    const tiltFrame = await evaluate.capture(classicClip);
    await evaluate("Array.from(document.querySelectorAll('button')).find(el => el.textContent === 'Reproduzir trecho na prévia').click()");
    await retry(async () => assert.notEqual(await evaluate.capture(classicClip), tiltFrame));
    assert.equal((await evaluate("window.studio.lyrics.saveTiltTuning({splitProbability: 2, tiltStyleProbability: 0, colorScheme: 'default'})")).code, "INVALID_ARGUMENT");
    assert.ok((await evaluate(`window.studio.lyrics.saveTiltTuning(${JSON.stringify(tiltTuning)})`)).ok);
    await evaluate("document.querySelector('[aria-label=\"Renderizador original\"] button:first-child').click()");
    await retry(async () => assert.ok(await evaluate("document.querySelector('[data-sonnet-status=ready] canvas')?.width > 0")));
    await evaluate("document.querySelector('.motion-workspaces button:last-child').click()");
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
    const liveLyrics = {
      version: 1, sourceFormat: "lrc", offsetMs: 0, duration: 10, title: "Sonnet ao vivo",
      lines: ["Primeira linha", "Linha recuperada"].map((text, i) => ({
        id: String(i), text, translation: `Tradução ${i + 1}`, startTime: i * 5, endTime: (i + 1) * 5,
        words: text.split(" ").map((word, position) => ({
          text: position === 0 ? `${word} ` : word,
          startTime: i * 5 + position, endTime: i * 5 + position + 1,
        })),
      })),
    };
    assert.equal((await evaluate("window.studio.lyrics.start({}, 0)")).code, "INVALID_ARGUMENT");
    assert.equal(await screen("typeof window.studioOutput.lyrics.command"), "undefined");
    const liveSonnet = await evaluate(`window.studio.lyrics.start(${JSON.stringify(liveLyrics)}, 0)`);
    assert.ok(liveSonnet.ok);
    assert.deepEqual(liveSonnet.value.active.settings.tuning, tuning);
    assert.deepEqual(liveSonnet.value.active.colors, projectionColors);
    await retry(async () => assert.ok(await screen(
      "document.querySelector('[data-lyrics-line=\"0\"] [data-sonnet-status=ready] canvas')?.width > 0"
    )));
    await screen("window.sonnetTestCanvas = document.querySelector('.sonnet-preview canvas'); true");
    assert.equal((await evaluate("window.studio.lyrics.saveSonnetTuning(null)")).ok, true);
    await retry(async () => {
      assert.equal((await screen("window.studioOutput.lyrics.state()")).value.active.settings.tuning, undefined);
      assert.equal(await screen("window.sonnetTestCanvas === document.querySelector('.sonnet-preview canvas')"), true);
    });
    assert.equal((await evaluate("window.studio.lyrics.jump(1)")).value.active.index, 1);
    assert.equal((await evaluate("window.studio.lyrics.command('pause')")).value.active.paused, true);
    await screen("window.paletteCanvas = document.querySelector('[data-sonnet-status=ready] canvas'); true");
    await retry(async () => assert.ok(await screen("!!window.paletteCanvas")));
    const updatedPalette = await evaluate(`window.studio.lyrics.saveProjectionPalette('sonnet', ${JSON.stringify({ ...projectionPalette, active: null })})`);
    assert.ok(updatedPalette.ok);
    await retry(async () => {
      const current = (await screen("window.studioOutput.lyrics.state()")).value.active;
      assert.equal(current.colors, undefined);
      assert.equal(current.index, 1);
      assert.equal(current.paused, true);
      assert.equal(await screen("window.paletteCanvas === document.querySelector('[data-sonnet-status=ready] canvas')"), true);
    });
    await retry(async () => assert.equal(await stage("document.querySelector('.stage-current')?.textContent"), "Linha recuperada"));
    await screen("setTimeout(() => location.reload(), 100); true");
    await delay(300);
    await retry(async () => {
      assert.equal((await screen("window.studioOutput.lyrics.state()")).value.active.id, liveSonnet.value.active.id);
      assert.ok(await screen("document.querySelector('[data-lyrics-line=\"1\"] [data-sonnet-status=ready] canvas')?.width > 0"));
    });
    const lumiere = await evaluate("window.studio.lyrics.switchVisualizer('lumiere')");
    assert.equal(lumiere.value.active.id, liveSonnet.value.active.id);
    assert.equal(lumiere.value.active.index, 1);
    assert.equal(lumiere.value.active.paused, true);
    assert.deepEqual(lumiere.value.active.settings.tuning, lumiereTuning);
    await retry(async () => assert.ok(await screen(
      "document.querySelector('[data-lyrics-line=\"1\"] [data-lumiere-status=ready] canvas')?.width > 0"
    )));
    await screen("window.lumiereTestCanvas = document.querySelector('[data-lumiere-status] canvas'); true");
    assert.equal((await evaluate("window.studio.lyrics.saveLumiereTuning(null)")).ok, true);
    assert.equal((await evaluate("window.studio.lyrics.getLumiereTuning()")).value, null);
    assert.equal((await screen("window.studioOutput.lyrics.state()")).value.active.settings.tuning, undefined);
    assert.equal(await screen("window.lumiereTestCanvas === document.querySelector('[data-lumiere-status=ready] canvas')"), true);
    assert.equal((await evaluate("window.studio.lyrics.command('previous')")).value.active.index, 0);
    await retry(async () => assert.ok(await screen(
      "document.querySelector('[data-lyrics-line=\"0\"] [data-lumiere-status=ready] canvas')?.width > 0"
    )));
    assert.equal((await evaluate("window.studio.lyrics.switchVisualizer('sonnet')")).value.active.index, 0);
    await retry(async () => assert.ok(await screen("document.querySelector('[data-sonnet-status=ready] canvas')?.width > 0")));
    for (const style of ["tempera", "lumiere", "tempera", "sonnet"]) {
      const switched = await evaluate(`window.studio.lyrics.switchVisualizer(${JSON.stringify(style)})`);
      assert.equal(switched.value.active.id, liveSonnet.value.active.id);
      assert.equal(switched.value.active.index, 0);
      assert.equal(switched.value.active.paused, true);
      await retry(async () => assert.ok(await screen(
        `document.querySelector('[data-lyrics-line="0"] [data-${style}-status=ready] canvas')?.width > 0`
      )));
      if (style !== "tempera") continue;
      const saved = (await evaluate("window.studio.lyrics.getTemperaTuning()")).value;
      assert.deepEqual(switched.value.active.settings.tuning, saved ?? undefined);
      await screen("window.temperaTestCanvas = document.querySelector('[data-tempera-status=ready] canvas'); true");
      const outputClip = saved && await screen(`(() => {
        const { x, y, width, height } = window.temperaTestCanvas.getBoundingClientRect();
        return { x, y, width, height, scale: 1 };
      })()`);
      const tunedFrame = outputClip && await screen.capture(outputClip);
      assert.equal((await evaluate("window.studio.lyrics.saveTemperaTuning(null)")).ok, true);
      assert.equal((await evaluate("window.studio.lyrics.getTemperaTuning()")).value, null);
      await retry(async () => {
        assert.equal((await screen("window.studioOutput.lyrics.state()")).value.active.settings.tuning, undefined);
        assert.equal(await screen("window.temperaTestCanvas === document.querySelector('[data-tempera-status=ready] canvas')"), true);
      });
      if (outputClip) await retry(async () => assert.notEqual(await screen.capture(outputClip), tunedFrame));
      assert.equal((await evaluate("window.studio.lyrics.command('next')")).value.active.index, 1);
      await retry(async () => assert.ok(await screen("document.querySelector('[data-lyrics-line=\"1\"] [data-tempera-status=ready] canvas')?.width > 0")));
      assert.equal((await evaluate("window.studio.lyrics.command('previous')")).value.active.index, 0);
    }
    for (const style of ["sonnet", "lumiere", "tempera"]) {
      assert.ok((await evaluate(`window.studio.lyrics.switchVisualizer(${JSON.stringify(style)})`)).ok);
      await retry(async () => assert.ok(await screen(`document.querySelector('[data-${style}-status=ready] canvas')?.width > 0`)));
      const switched = await evaluate("window.studio.lyrics.switchVisualizer('still')");
      assert.equal(switched.value.active.id, liveSonnet.value.active.id);
      assert.equal(switched.value.active.index, 0);
      assert.equal(switched.value.active.paused, true);
      await retry(async () => assert.equal(await screen(
        "document.querySelector('[data-folia-still]')?.shadowRoot.querySelector('.leading-tight')?.textContent"
      ), liveLyrics.lines[0].text));
      if (style === "sonnet") {
        assert.ok((await evaluate(`window.studio.lyrics.saveProjectionPalette('still', ${JSON.stringify(projectionPalette)})`)).ok);
        await retry(async () => assert.equal(await screen(
          "document.querySelector('[data-folia-still]').shadowRoot.querySelector('.leading-tight').style.color"
        ), "rgb(255, 242, 216)"));
        assert.ok((await evaluate("window.studio.lyrics.saveProjectionPalette('still', {active:null,saved:[]})")).ok);
      }
      await screen("window.stillTestRoot = document.querySelector('[data-folia-still]'); true");
      assert.ok((await evaluate(`window.studio.lyrics.saveStillTuning(${JSON.stringify(stillTuning)})`)).ok);
      await retry(async () => assert.equal(await screen(`(() => {
        const host = document.querySelector('[data-folia-still]');
        return host === window.stillTestRoot && host.shadowRoot.querySelector('.leading-tight').style.scale === '1.25' &&
          host.shadowRoot.querySelector('.tracking-wide.mt-3').style.scale === String(1.25 * 1.35);
      })()`), true));
      assert.ok((await evaluate(`window.studio.lyrics.saveStillTuning(${JSON.stringify({ ...stillTuning, hideTranslationSubtitle: true })})`)).ok);
      await retry(async () => assert.equal(await screen(
        "!!document.querySelector('[data-folia-still]')?.shadowRoot.querySelector('.tracking-wide.mt-3')"
      ), false));
      assert.ok((await evaluate("window.studio.lyrics.saveStillTuning(null)")).ok);
      await retry(async () => assert.equal(await screen(
        "document.querySelector('[data-folia-still]')?.shadowRoot.querySelector('.leading-tight')?.style.scale"
      ), "1"));
      assert.equal((await evaluate("window.studio.lyrics.command('next')")).value.active.index, 1);
      await retry(async () => assert.equal(await screen(
        "document.querySelector('[data-folia-still]')?.shadowRoot.querySelector('.leading-tight')?.textContent"
      ), liveLyrics.lines[1].text));
      assert.equal((await evaluate("window.studio.lyrics.command('previous')")).value.active.index, 0);
      const back = await evaluate(`window.studio.lyrics.switchVisualizer(${JSON.stringify(style)})`);
      assert.equal(back.value.active.index, 0);
      assert.equal(back.value.active.paused, true);
      await retry(async () => assert.ok(await screen(`document.querySelector('[data-${style}-status=ready] canvas')?.width > 0`)));
    }
    for (const style of ["sonnet", "lumiere", "tempera", "still"]) {
      const previousSelector = style === "still" ? "[data-folia-still]" : `[data-${style}-status=ready] canvas`;
      assert.ok((await evaluate(`window.studio.lyrics.switchVisualizer('${style}')`)).ok);
      await retry(async () => assert.equal(await screen(`!!document.querySelector('${previousSelector}')`), true));
      const next = (await evaluate("window.studio.lyrics.switchVisualizer('classic')")).value.active;
      assert.equal(next.id, liveSonnet.value.active.id);
      assert.equal(next.index, 0);
      assert.equal(next.paused, true);
      assert.deepEqual(next.settings.tuning, classicTuning);
      await retry(async () => assert.equal(await screen(classicCanvas), true));
      await screen("window.vncsClassicCanvas = document.querySelector('[data-folia-classic]').shadowRoot.querySelector('canvas'); true");
      assert.ok((await evaluate("window.studio.lyrics.saveClassicTuning(null)")).ok);
      assert.equal((await evaluate("window.studio.lyrics.getClassicTuning()")).value, null);
      await retry(async () => assert.equal(await screen(
        "window.vncsClassicCanvas === document.querySelector('[data-folia-classic]').shadowRoot.querySelector('canvas')"
      ), true));
      assert.equal((await evaluate("window.studio.lyrics.command('next')")).value.active.index, 1);
      await retry(async () => assert.equal(await screen("document.querySelector('[data-folia-classic]').shadowRoot.textContent.includes('recuperada')"), true));
      assert.equal((await evaluate("window.studio.lyrics.command('previous')")).value.active.index, 0);
      assert.ok((await evaluate(`window.studio.lyrics.saveClassicTuning(${JSON.stringify(classicTuning)})`)).ok);
      const back = (await evaluate(`window.studio.lyrics.switchVisualizer('${style}')`)).value.active;
      assert.equal(back.index, 0);
      assert.equal(back.paused, true);
      await retry(async () => assert.equal(await screen(`!!document.querySelector('${previousSelector}')`), true));
    }
    for (const style of ["sonnet", "lumiere", "tempera", "still", "classic"]) {
      const previousSelector = ["still", "classic"].includes(style) ? `[data-folia-${style}]` : `[data-${style}-status=ready] canvas`;
      assert.ok((await evaluate(`window.studio.lyrics.switchVisualizer('${style}')`)).ok);
      await retry(async () => assert.equal(await screen(`!!document.querySelector('${previousSelector}')`), true));
      const next = (await evaluate("window.studio.lyrics.switchVisualizer('tilt')")).value.active;
      assert.equal(next.id, liveSonnet.value.active.id);
      assert.equal(next.index, 0);
      assert.equal(next.paused, true);
      assert.deepEqual(next.settings.tuning, tiltTuning);
      await retry(async () => assert.equal(await screen(tiltCanvas), true));
      await screen("window.vncsTiltCanvas = document.querySelector('[data-folia-tilt]').shadowRoot.querySelector('canvas'); true");
      assert.ok((await evaluate("window.studio.lyrics.saveTiltTuning(null)")).ok);
      assert.equal((await evaluate("window.studio.lyrics.getTiltTuning()")).value, null);
      await retry(async () => assert.equal(await screen(
        "window.vncsTiltCanvas === document.querySelector('[data-folia-tilt]').shadowRoot.querySelector('canvas')"
      ), true));
      assert.equal((await evaluate("window.studio.lyrics.command('next')")).value.active.index, 1);
      await retry(async () => assert.match(await screen(
        "document.querySelector('[data-folia-tilt]').shadowRoot.textContent"
      ), /recuperada/i));
      assert.equal((await evaluate("window.studio.lyrics.command('previous')")).value.active.index, 0);
      assert.ok((await evaluate(`window.studio.lyrics.saveTiltTuning(${JSON.stringify(tiltTuning)})`)).ok);
      const back = (await evaluate(`window.studio.lyrics.switchVisualizer('${style}')`)).value.active;
      assert.equal(back.index, 0);
      assert.equal(back.paused, true);
      await retry(async () => assert.equal(await screen(`!!document.querySelector('${previousSelector}')`), true));
    }
    assert.equal((await evaluate("window.studio.lyrics.command('stop')")).value.active, null);
    assert.equal((await evaluate(`window.studio.projection.start(${JSON.stringify(id)}, 0)`)).ok, true);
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
    assert.equal((await evaluate(`window.studio.lyrics.saveTemperaTuning(${JSON.stringify(temperaTuning)})`)).ok, true);
    assert.equal((await evaluate(`window.studio.lyrics.saveStillTuning(${JSON.stringify(stillTuning)})`)).ok, true);
  });
  await launch(async (evaluate) => {
    assert.deepEqual((await evaluate("window.studio.lyrics.getProjectionPalette('sonnet')")).value,
      { ...projectionPalette, active: null });
    assert.deepEqual((await evaluate("window.studio.lyrics.getProjectionPalette('lumiere')")).value, { active: null, saved: [] });
    assert.deepEqual((await evaluate("window.studio.preferences.getAppearance()")).value, appearance);
    await evaluate.colorScheme("light");
    await retry(async () => assert.equal(await evaluate("document.querySelector('.operator-shell').dataset.theme"), "dark"));
    assert.deepEqual((await evaluate("window.studio.lyrics.getTiltTuning()")).value, tiltTuning);
    assert.ok((await evaluate("window.studio.lyrics.saveTiltTuning(null)")).ok);
    assert.deepEqual((await evaluate("window.studio.lyrics.getClassicTuning()")).value, classicTuning);
    assert.ok((await evaluate("window.studio.lyrics.saveClassicTuning(null)")).ok);
    assert.deepEqual((await evaluate("window.studio.lyrics.getTemperaTuning()")).value, temperaTuning);
    assert.deepEqual((await evaluate("window.studio.lyrics.getStillTuning()")).value, stillTuning);
    assert.equal((await evaluate("window.studio.lyrics.saveStillTuning(null)")).ok, true);
    assert.equal((await evaluate("window.studio.lyrics.saveTemperaTuning(null)")).ok, true);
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
    await evaluate("Array.from(document.querySelectorAll('button')).find(el => el.textContent === 'Descartar rascunho').click()");
    await retry(async () => assert.equal(await evaluate("document.activeElement.textContent"), "Cancelar"));
    await evaluate("document.querySelector('.vncs-confirm button[value=cancel]').click()");
    await retry(async () => assert.equal(await evaluate("document.querySelector('.vncs-confirm').open"), false));
    assert.equal(await evaluate("document.querySelector('.presentation-editor > label input').value"), "");
  });
  console.log("Electron: Bíblia offline, persistência e recuperação de rascunho após reinício, telão e retorno sincronizados.");
  console.log(`Perfil de teste: ${profile}`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
