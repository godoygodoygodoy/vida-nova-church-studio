function createMusicSearch(providers) {
  return async function searchMetadata(query) {
    const matches = new Map();
    const responses = await Promise.allSettled(providers.map((provider) =>
      Promise.resolve().then(() => provider.searchMetadata(query))));
    const failures = responses.filter((result) => result.status === "rejected");
    if (failures.length && failures.length === responses.length) throw failures[0].reason;
    for (const result of responses) {
      if (result.status !== "fulfilled") continue;
      for (const { id, title, artist } of result.value) {
        if (!matches.has(id)) matches.set(id, { id, title, artist });
      }
    }
    return [...matches.values()];
  };
}

module.exports = { createMusicSearch };
