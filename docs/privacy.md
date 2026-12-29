# Data and external services

GameKeepsake is a local-first launcher. It does not require a separate GameKeepsake account or send analytics. Game paths, artwork, settings, and cached metadata remain in the application's user-data directory on your computer. Steam may require its own client and account to play Steam games.

When requesting artwork or game details, the launcher may contact Steam, Cover Century, SteamGridDB, or IGDB using the game's name or Steam App ID. Local executable paths are not part of those requests. SteamGridDB and IGDB require optional user-supplied credentials; those are stored through the system's secure storage when available, or kept in memory for the session. Cached artwork and metadata can be used without another network request. Manual refresh and first-time lookups can contact providers again.

The public landing page uses a fictional demo library generated locally in the browser. It never reads the visitor's installed games or contacts the artwork providers. The hosting service may log ordinary web requests.

Game artwork, screenshots, and game metadata are third-party content and are not licensed by the project's MIT license. Review provider terms and applicable rights before sharing third-party assets. The development build does not distribute game artwork or games.
