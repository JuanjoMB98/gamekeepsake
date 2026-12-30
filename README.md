<div align="center">
  <img src="assets/icon.png" width="100" alt="GameKeepsake icon">
  <h1>GameKeepsake</h1>
  <p><strong>Digital games. Physical feeling.</strong></p>
  <p>A minimalist, open-source PC game launcher inspired by the care and character of a physical collection.</p>
  <a href="https://github.com/JuanjoMB98/gamekeepsake/releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/JuanjoMB98/gamekeepsake?include_prereleases&label=release"></a>
  <a href="https://github.com/JuanjoMB98/gamekeepsake/actions/workflows/ci.yml"><img alt="Tests and build" src="https://github.com/JuanjoMB98/gamekeepsake/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-334b52"></a>
  <p><a href="#download"><strong>Download for Windows</strong></a> · <a href="https://juanjomb98.github.io/gamekeepsake/">Live demo</a> · <a href="README.es.md">Español</a></p>
</div>

<p align="center">
  <img src="website/media/gamekeepsake-readme.gif" alt="GameKeepsake promotional film showcasing the 3D collection" width="100%">
</p>

<p align="center"><a href="https://juanjomb98.github.io/gamekeepsake/#trailer">Watch the film with sound</a> · <a href="promo/">Film source and credits</a></p>

## Features

- **3D collection.** Browse, rotate and inspect realistic 3D DVD cases and discs.
- **One library.** Discover installed Steam games automatically and add games from other platforms using their local executables.
- **Personalized artwork.** Import full-wrap PNG covers (front, spine and back) or custom disc labels. Discs reuse the cover artwork when no label is supplied.
- **Automatic artwork.** Full covers from Cover Century first, Steam artwork as a fallback, and optional SteamGridDB and IGDB. Downloads are cached locally.
- **On-demand information.** Cached game details and screenshots in a dedicated panel.
- **Desktop and TV modes.** Navigate with a controller, inspect artwork with the right stick and use the full-screen interface designed for Moonlight/Sunshine.
- **Local-first.** Your library, settings and cached assets stay on your PC. No GameKeepsake account required.

## Download

**Windows 10/11 (64-bit)** · Early preview

Get the latest version from [GitHub Releases](https://github.com/JuanjoMB98/gamekeepsake/releases).

| File | Purpose |
| --- | --- |
| `GameKeepsake-Setup-<version>-x64.exe` | Recommended Windows installer |
| `GameKeepsake-Portable-<version>-x64.exe` | Run without installing |
| `SHA256SUMS.txt` | Verify download integrity |

> The executables are currently unsigned, so Windows SmartScreen may display a warning. Verify the source and checksum before running.

## Quick start

1. Open GameKeepsake. Installed Steam games are detected automatically.
2. Open **Options → Games** to add other executables or configure Steam library folders.
3. Open **Options → Assets** to choose artwork sources, import PNGs or refresh cached images. See the [artwork guide](docs/artwork.md) for supported formats and provider setup.

<details>
<summary>TV mode and controller controls</summary>

Launch the installed executable (`game-launcher.exe`) with `--tv` to start in full screen. Add it as an application in Sunshine to access it through Moonlight.

| Control | Action |
| --- | --- |
| Left stick / D-pad | Browse |
| A | Play |
| Right stick | Inspect |
| X / R3 | Flip case or disc |
| Y | Switch display mode |
| LB / B | Open or close game information |
| LT (in information panel) | Refresh information |
| Start | Options |

Some settings require a keyboard or mouse. Controller streaming, return-to-launcher focus and live external providers are still being validated.

</details>

GameKeepsake launches installed games through their existing clients or executables; it does not distribute games or replace storefront licenses.

## Development

Built with Electron, Three.js and JavaScript. Requires Node.js LTS and npm.

```bash
git clone https://github.com/JuanjoMB98/gamekeepsake.git
cd gamekeepsake
npm ci
npm start
```

| Command | Purpose |
| --- | --- |
| `npm test` | Run automated tests |
| `npm run start:tv` | Start in TV mode |
| `npm run build` | Bundle the renderer |
| `npm run dist:win` | Build Windows binaries in `dist/` (on Windows) |
| `npm run build:site` | Build the landing page into `website/public/` |
| `npm run preview:site` | Preview the website locally |

## Project & community

For bugs and suggestions, open an [issue](https://github.com/JuanjoMB98/gamekeepsake/issues). Contributions are welcome.

[Contributing](CONTRIBUTING.md) · [Roadmap](docs/roadmap.md) · [Changelog](CHANGELOG.md) · [Architecture](docs/architecture.md) · [Privacy](docs/privacy.md) · [Publishing](docs/publishing.md)

## License

Licensed under the [MIT License](LICENSE). Game artwork and third-party dependencies retain their respective rights and licenses. The public demo uses original fictional artwork.

Created by [JuanjoMB98](https://github.com/JuanjoMB98).
