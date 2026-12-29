class GameLibrary {
  constructor(providers) {
    this.providers = providers;
    this.games = new Map();
  }

  async scan() {
    const results = await Promise.allSettled(this.providers.map(p => p.discover()));
    const next = new Map();
    const errors = [];
    results.forEach((result, index) => {
      const provider = this.providers[index];
      if (result.status === 'rejected') {
        errors.push({ provider: provider.id, message: result.reason?.message || String(result.reason) });
        return;
      }
      for (const game of result.value) {
        next.set(game.id, { ...game, provider: provider.id });
      }
    });
    this.games = next;
    return { games: [...next.values()].sort((a, b) => a.title.localeCompare(b.title)), errors };
  }

  async launch(id) {
    const game = this.games.get(id);
    if (!game) throw new Error('Game not found. Refresh the library.');
    const provider = this.providers.find(p => p.id === game.provider);
    return provider.launch(game);
  }
}
module.exports = { GameLibrary };
