import { parseLrc, parsePlainLyrics, parseTtml, parseVtt } from "./parser";

export const lyricExtensions = [".lrc", ".srt", ".vtt", ".ttml", ".xml", ".txt", ".md"];
const maxBytes = 1024 * 1024;

export async function importLyricFile(file: File, group: 2 | 4) {
  if (file.size > maxBytes) throw new Error("A letra excede o limite de 1 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const encoding = bytes[0] === 255 && bytes[1] === 254 ? "utf-16le" :
    bytes[0] === 254 && bytes[1] === 255 ? "utf-16be" : "utf-8";
  let input: string;
  try { input = new TextDecoder(encoding, { fatal: true }).decode(bytes); }
  catch { throw new Error("Codificação inválida. Salve o arquivo em UTF-8 ou UTF-16 com BOM."); }
  if (/[\x00-\x08\x0B\x0E-\x1F]/u.test(input)) throw new Error("O arquivo contém dados binários.");
  if (!input.trim()) throw new Error("O arquivo de letra está vazio.");
  const extension = file.name.match(/\.[^.]+$/)?.[0].toLowerCase();
  let document;
  switch (extension) {
    case ".lrc": document = parseLrc(input); break;
    case ".srt":
    case ".vtt": document = parseVtt(input); break;
    case ".ttml":
    case ".xml": document = parseTtml(input); break;
    case ".txt":
    case ".md": document = parsePlainLyrics(input, group); break;
    default: throw new Error("Formato de letra não suportado.");
  }
  if (!document.lines.length) throw new Error("Nenhuma linha de letra válida foi encontrada.");
  return document;
}
