const { version } = require("../../package.json");
const { validId } = require("./presentations");

let nextRequest = 0;
async function searchMusic(query) {
  if (Date.now() < nextRequest) throw new Error("Aguarde antes de repetir a pesquisa.");
  nextRequest = Date.now() + 1100;
  const phrase = query.replace(/["\\]/g, "\\$&");
  const url = new URL("https://musicbrainz.org/ws/2/recording");
  url.search = new URLSearchParams({ query: `recording:"${phrase}" OR artist:"${phrase}"`, fmt: "json", limit: "20" });
  const response = await fetch(url, {
    headers: { "User-Agent": `VidaNovaChurchStudio/${version} ( https://github.com/godoygodoygodoy/vida-nova-church-studio )` },
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`MusicBrainz respondeu HTTP ${response.status}.`);
  const result = await response.json();
  return result.recordings.filter((record) => validId(record.id) && typeof record.title === "string").map((record) => ({
    id: record.id, title: record.title.slice(0, 120),
    artist: (record["artist-credit"] ?? []).map((credit) => `${credit.name}${credit.joinphrase ?? ""}`).join("").slice(0, 120),
  }));
}

module.exports = { searchMusic };
