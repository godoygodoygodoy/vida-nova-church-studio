const DEFAULT_TIMEOUT_MS = 12000;
const MAX_RESULTS_PER_PROVIDER = 30;

function normalizeText(value) {
  return typeof value === "string"
    ? value.normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "").toLocaleLowerCase("pt-BR")
      .replace(/[^\\p{L}\\p{N}]+/gu, " ").trim()
    : "";
}

function normalizeMatch(match, provider, index) {
  if (!match || typeof match !== "object") return null;
  const id = typeof match.id === "string" ? match.id.trim() : "";
  const title = typeof match.title === "string" ? match.title.trim() : "";
  const artist = typeof match.artist === "string" ? match.artist.trim() : "";
  if (!id || !title || !artist || id.length > 256 || title.length > 120 || artist.length > 120) return null;
  return { id, title, artist, provider: provider.id, providerName: provider.name, providerOrder: index };
}

function createMusicSearch(providers, options = {}) {
  const timeoutMs = Number.isInteger(options.timeoutMs) && options.timeoutMs >= 1000 && options.timeoutMs <= 60000
    ? options.timeoutMs : DEFAULT_TIMEOUT_MS;

  if (!Array.isArray(providers) || providers.some((provider) =>
    !provider || typeof provider.searchMetadata !== "function")) {
    throw new TypeError("Cada provedor precisa declarar searchMetadata.");
  }
  const configuredProviders = providers.map((provider, index) => ({
    ...provider,
    id: typeof provider.id === "string" && provider.id.trim() ? provider.id.trim() : `provider-${index + 1}`,
    name: typeof provider.name === "string" && provider.name.trim() ? provider.name.trim() : `Provedor ${index + 1}`,
  }));

  return async function searchMetadata(query, options = {}) {
    if (typeof query !== "string" || query.trim().length < 2 || query.length > 120) {
      throw new TypeError("Informe pelo menos dois caracteres para pesquisar.");
    }
    const normalizedQuery = query.trim();
    const externalSignal = options?.signal;
    if (externalSignal?.aborted) throw new Error("Pesquisa cancelada.");

    const responses = await Promise.allSettled(configuredProviders.map(async (provider) => {
      const controller = new AbortController();
      const abortFromCaller = () => controller.abort(externalSignal?.reason);
      externalSignal?.addEventListener("abort", abortFromCaller, { once: true });
      const timeout = setTimeout(() => controller.abort(new Error("Tempo limite excedido.")), timeoutMs);
      try {
        const matches = await provider.searchMetadata(normalizedQuery, { signal: controller.signal });
        if (!Array.isArray(matches)) throw new Error("O provedor retornou uma resposta inválida.");
        return matches.slice(0, MAX_RESULTS_PER_PROVIDER)
          .map((match) => normalizeMatch(match, provider, configuredProviders.indexOf(provider)))
          .filter(Boolean);
      } finally {
        clearTimeout(timeout);
        externalSignal?.removeEventListener("abort", abortFromCaller);
      }
    }));

    if (externalSignal?.aborted) throw new Error("Pesquisa cancelada.");
    const failures = responses.filter((result) => result.status === "rejected");
    const successful = responses.filter((result) => result.status === "fulfilled");
    if (!successful.length) {
      const firstError = failures[0]?.reason;
      throw new Error(firstError instanceof Error ? firstError.message : "Nenhum provedor de música está disponível.");
    }

    const matches = [];
    const seen = new Set();
    for (const response of successful) {
      for (const match of response.value) {
        const key = `${normalizeText(match.title)}::${normalizeText(match.artist)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        matches.push({ id: match.id, title: match.title, artist: match.artist });
      }
    }
    return matches;
  };
}

module.exports = { createMusicSearch, normalizeText, normalizeMatch };
