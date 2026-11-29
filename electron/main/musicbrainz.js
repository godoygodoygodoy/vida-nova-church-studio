const { version } = require("../../package.json");
const { validId } = require("./presentations");

let nextRequest = 0;

function escapeLucene(value) {
  return value.replace(/[+\-!(){}\[\]^"~*?:\\/]/g, "\\$&");
}

async function searchMusic(query) {
  const now = Date.now();
  if (now < nextRequest) {
    const wait = Math.ceil((nextRequest - now) / 1000);
    throw new Error(`Aguarde ${wait}s antes de pesquisar novamente no MusicBrainz.`);
  }
  nextRequest = now + 1100;

  const term = escapeLucene(query.trim());
  const url = new URL("https://musicbrainz.org/ws/2/recording/");
  url.search = new URLSearchParams({
    query: `recording:${term} OR artist:${term}`,
    fmt: "json",
    limit: "20",
  }).toString();

  let response;
  try {
    response = await fetch(url, {
      headers: {
        "User-Agent": `VidaNovaChurchStudio/${version} (https://github.com/godoygodoygodoy/vida-nova-church-studio)`,
        Accept: "application/json",
      },
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      throw new Error("O MusicBrainz demorou para responder. Tente novamente.");
    }
    throw new Error("Não foi possível conectar ao MusicBrainz. Verifique a internet.");
  }

  if (response.status === 503) {
    throw new Error("MusicBrainz está temporariamente indisponível ou limitou as consultas. Aguarde um pouco.");
  }
  if (!response.ok) throw new Error(`MusicBrainz respondeu HTTP ${response.status}.`);

  const result = await response.json();
  const recordings = Array.isArray(result.recordings) ? result.recordings : [];
  return recordings.filter((record) =>
    validId(record.id) && typeof record.title === "string"
  ).map((record) => ({
    id: record.id,
    title: record.title.slice(0, 120),
    artist: (record["artist-credit"] ?? [])
      .map((credit) => `${credit.name ?? ""}${credit.joinphrase ?? ""}`)
      .join("")
      .slice(0, 120),
  }));
}

module.exports = { searchMusic };
