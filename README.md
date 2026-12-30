<div align="center">
  <img src="assets/icon.png" width="100" alt="GameKeepsake icon">
  <h1>GameKeepsake</h1>
  <p><strong>Digital games. Physical feeling.</strong></p>
  <p>A minimalist open-source PC game launcher for people who care about their collection.</p>
  <a href="https://github.com/JuanjoMB98/gamekeepsake/releases"><img alt="GitHub release" src="https://img.shields.io/github/v/release/JuanjoMB98/gamekeepsake?include_prereleases&label=release"></a>
  <a href="https://github.com/JuanjoMB98/gamekeepsake/actions/workflows/ci.yml"><img alt="Tests and build" src="https://github.com/JuanjoMB98/gamekeepsake/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-334b52"></a>
  <img alt="Windows 10 and 11 x64" src="https://img.shields.io/badge/Windows-10%2F11%20x64-334b52">
  <p><a href="https://github.com/JuanjoMB98/gamekeepsake/releases"><strong>Download for Windows</strong></a> · <a href="https://juanjomb98.github.io/gamekeepsake/">Website</a> · <a href="#features">Features</a> · <a href="README.es.md">Español</a> · <a href="CONTRIBUTING.md">Contribute</a></p>
</div>

[![GameKeepsake launch film preview](website/media/gamekeepsake-readme.gif)](https://juanjomb98.github.io/gamekeepsake/#trailer)

<p align="center"><a href="https://juanjomb98.github.io/gamekeepsake/#trailer"><strong>Watch the launch film with sound</strong></a> · 24 seconds · <a href="website/media/gamekeepsake-promo.mp4">MP4</a> · <a href="promo/">Film source and credits</a></p>

![Interactive DVD collection using original fictional cover art](assets/collection-preview.jpg)

*Actual 3D catalog demo with fictional games and original artwork.*

## Why GameKeepsake?

Physical games have a special character: the box, the cover, the spine lined up on the shelf. GameKeepsake brings that feeling back to a digital collection. A clean, local-first launcher that puts your games front and center.

## Download

Open [GitHub Releases](https://github.com/JuanjoMB98/gamekeepsake/releases) and choose the latest Windows preview.

| File | Description |
| --- | --- |
| `GameKeepsake-Setup-<version>-x64.exe` | Recommended installer for Windows 10/11 (64-bit) |
| `GameKeepsake-Portable-<version>-x64.exe` | Run without installation |
| `SHA256SUMS.txt` | SHA-256 checksums of the downloads |

The project is in preview. The executables are **not digitally signed**; Windows may display a SmartScreen warning. Check the release source and checksum before running. Report issues [here](https://github.com/JuanjoMB98/gamekeepsake/issues).

## Features

- **3D collection:** browse realistic DVD cases and discs, rotate and inspect them.
- **Your artwork:** import a full wrap PNG, including spine and back, or a separate disc PNG.
- **Automatic covers:** optional sources, a persistent local cache, and manual overrides.
- **One library:** detect installed Steam games and add executables from other stores manually.
- **Game information:** descriptions, release dates, genres, and cached screenshots on demand.
- **TV mode:** controller navigation, right-stick inspection and full-screen display designed for Moonlight/Sunshine.
- **Local-first:** no separate GameKeepsake account; paths, settings and cached assets stay on your PC.

GameKeepsake launches your installed games through their existing clients or executables. It does not provide games, bypass DRM, or replace storefront licenses.

## Getting started

Install the app or run the portable version. Steam games are detected automatically; use **Options → Games** to add other local executables and Steam library folders. **Options → Assets** lets you replace artwork, select a provider, and refresh the cache.

| Controller | Action |
| --- | --- |
| Left stick / D-pad | Browse |
| A | Play |
| Right stick | Inspect |
| X / R3 | Rotate |
| Y | Switch cases/discs |
| LB / B | Open/close information |
| LT (in information panel) | Refresh |
| Start | Options |

In Windows, launch the executable with `--tv` to open full-screen mode. Add it as an application in Sunshine to use the launcher with Moonlight. Real controller streaming and live external API behavior are still being validated.

## Development

Requires a recent Node.js LTS and npm. Windows 10/11 is the desktop target.

```bash
git clone https://github.com/JuanjoMB98/gamekeepsake.git
cd gamekeepsake
npm ci
npm start
```

```bash
npm test
npm run build
npm run build:site
npm run preview:site
```

The bilingual landing page runs at http://127.0.0.1:4173 and shares the real Three.js catalog. The deployable static website is generated into `website/public/`.

Build the Windows installer and portable executable on Windows:

```bash
npm run dist:win
```

Outputs are generated in `dist/`. The GitHub Actions release workflow builds Windows binaries and checksums from a new version, and publishes them as a preview release.

## Documentation & community

- [Spanish guide](README.es.md)
- [Artwork formats and providers](docs/artwork.md)
- [Architecture](docs/architecture.md)
- [Privacy](docs/privacy.md)
- [Roadmap](docs/roadmap.md)
- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)
- [Publishing guide](docs/publishing.md)

## License

GameKeepsake's source code is licensed under the [MIT License](LICENSE). Game artwork and third-party dependencies keep their respective rights and licenses. The public demo uses fictional artwork created for this project.

Created by [JuanjoMB98](https://github.com/JuanjoMB98).
