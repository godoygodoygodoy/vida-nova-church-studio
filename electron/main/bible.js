const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const ids = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SOL ISA JER LAM EZE DAN HOS JOE AMO OBA JON MIC NAH HAB ZEP HAG ZEC MAL MAT MAR LUK JOH ACT ROM 1CO 2CO GAL EPH PHI COL 1TH 2TH 1TI 2TI TIT PHM HEB JAM 1PE 2PE 1JO 2JO 3JO JUD REV".split(" ");
const names = "Gênesis|Êxodo|Levítico|Números|Deuteronômio|Josué|Juízes|Rute|1 Samuel|2 Samuel|1 Reis|2 Reis|1 Crônicas|2 Crônicas|Esdras|Neemias|Ester|Jó|Salmos|Provérbios|Eclesiastes|Cânticos|Isaías|Jeremias|Lamentações|Ezequiel|Daniel|Oséias|Joel|Amós|Obadias|Jonas|Miquéias|Naum|Habacuque|Sofonias|Ageu|Zacarias|Malaquias|Mateus|Marcos|Lucas|João|Atos|Romanos|1 Coríntios|2 Coríntios|Gálatas|Efésios|Filipenses|Colossenses|1 Tessalonicenses|2 Tessalonicenses|1 Timóteo|2 Timóteo|Tito|Filemom|Hebreus|Tiago|1 Pedro|2 Pedro|1 João|2 João|3 João|Judas|Apocalipse".split("|");
const normalize = (value) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
let corpus;

function loadBible() {
  if (corpus) return corpus;
  const books = new Map(ids.map((id, index) => [id, { id, name: names[index], chapters: new Map() }]));
  const verses = [];
  const text = readFileSync(join(__dirname, "../../resources/bible/porbr2018.txt"), "utf8");
  for (const line of text.trim().split(/\r?\n/)) {
    const match = /^(\w{3}) (\d+):(\d+(?:-\d+)?) (.+)$/.exec(line);
    if (!match || !books.has(match[1])) throw new Error("Versículo incompatível com a edição BLIVRE.");
    const [, id, chapter, number, content] = match;
    const book = books.get(id);
    if (!book.chapters.has(Number(chapter))) book.chapters.set(Number(chapter), []);
    const verse = { book: id, bookName: book.name, chapter: Number(chapter), number, text: content };
    book.chapters.get(Number(chapter)).push(verse);
    verses.push({ verse, lookup: normalize(`${book.name} ${chapter}:${number} ${content}`) });
  }
  corpus = { books, verses };
  return corpus;
}

function registerBibleHandlers(ipcMain, isOperator) {
  const channels = {
    books: [(a) => a.length === 0, () => [...loadBible().books.values()].map(({ id, name, chapters }) => ({ id, name, chapters: [...chapters.keys()] }))],
    chapter: [(a) => a.length === 2 && ids.includes(a[0]) && Number.isInteger(a[1]) && a[1] > 0 && a[1] <= 150,
      (id, chapter) => loadBible().books.get(id).chapters.get(chapter) ?? []],
    search: [(a) => a.length === 1 && typeof a[0] === "string" && a[0].trim().length > 0 && a[0].length <= 120,
      (query) => {
        const term = normalize(query.trim());
        const match = /^(.*?)\s+(\d+)(?:\s*[:.]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?$/.exec(term);
        if (match) {
          const book = [...loadBible().books.values()].find((item) =>
            normalize(item.name) === match[1] || item.id.toLowerCase() === match[1]);
          if (book) {
            const chapter = book.chapters.get(Number(match[2])) ?? [];
            if (!match[3]) return chapter;
            const start = Number(match[3]);
            const end = Number(match[4] ?? start);
            return chapter.filter((verse) => {
              const [first, last = first] = verse.number.split("-").map(Number);
              return end >= start && last >= start && first <= end;
            });
          }
        }
        return loadBible().verses.filter((item) => item.lookup.includes(term)).slice(0, 100).map(({ verse }) => verse);
      }],
  };
  for (const [channel, [validate, action]] of Object.entries(channels)) {
    ipcMain.handle(`bible:${channel}`, (event, ...args) => {
      if (!isOperator(event)) return { ok: false, code: "FORBIDDEN" };
      if (!validate(args)) return { ok: false, code: "INVALID_ARGUMENT" };
      try { return { ok: true, value: action(...args) }; }
      catch (error) {
        console.error("Falha ao consultar a Bíblia local.", error);
        return { ok: false, code: "STORAGE_UNAVAILABLE" };
      }
    });
  }
}

module.exports = { registerBibleHandlers, loadBible };
