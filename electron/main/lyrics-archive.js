const yauzl = require("yauzl");
const path = require("node:path");

const limit = 1024 * 1024;
const allowed = new Set([".lrc", ".srt", ".vtt", ".ttml", ".xml", ".txt", ".md"]);
const rejected = /\.(?:exe|msi|dll|scr|com|bat|cmd|ps1|js|vbs|lnk|sh|jar)$/i;

function readLyricsArchive(input) {
  if (!(input instanceof Uint8Array) || input.byteLength > 8 * limit) {
    return Promise.reject(new Error("O ZIP excede o limite de 8 MB ou é inválido."));
  }
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(Buffer.from(input), { lazyEntries: true, strictFileNames: true }, (error, zip) => {
      if (error) return reject(new Error("Não foi possível abrir o ZIP."));
      const files = [];
      let total = 0;
      function fail(message) {
        zip.close();
        reject(new Error(message));
      }
      zip.on("error", () => fail("ZIP inválido, corrompido ou com caminho inseguro."));
      zip.on("end", () => resolve(files));
      if (zip.entryCount > 128) return fail("O ZIP excede o limite de 128 entradas.");
      zip.on("entry", (entry) => {
        const name = entry.fileName;
        const mode = (entry.externalFileAttributes >>> 16) & 0o170000;
        if (name.includes("\\") || name.includes(":") || name.startsWith("/") ||
            name.split("/").includes("..") || mode === 0o120000 || rejected.test(name) ||
            (entry.generalPurposeBitFlag & 1)) {
          return fail("O ZIP contém uma entrada insegura ou criptografada.");
        }
        total += entry.uncompressedSize;
        if (total > 8 * limit) return fail("O ZIP excede 8 MB descompactados.");
        if (!allowed.has(path.posix.extname(name).toLowerCase())) return zip.readEntry();
        if (entry.uncompressedSize > limit) return fail("Uma letra no ZIP excede 1 MB.");
        zip.openReadStream(entry, (streamError, stream) => {
          if (streamError) return fail("Não foi possível ler uma letra no ZIP.");
          let size = 0;
          const chunks = [];
          stream.on("error", () => fail("Falha na descompactação de uma letra."));
          stream.on("data", (chunk) => {
            size += chunk.length;
            if (size > limit) {
              stream.destroy();
              fail("Uma letra no ZIP excede 1 MB.");
            } else chunks.push(chunk);
          });
          stream.on("end", () => {
            files.push({ name, bytes: new Uint8Array(Buffer.concat(chunks)) });
            zip.readEntry();
          });
        });
      });
      zip.readEntry();
    });
  });
}

module.exports = { readLyricsArchive };
