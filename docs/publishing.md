# Publishing GameKeepsake

The application and website have separate build commands. The Windows preview workflow creates downloadable GitHub releases for new versions. The landing deployment remains manual.

## Local landing page

```bash
npm ci
npm run build:site
npm run preview:site
```

Open http://127.0.0.1:4173. The deployment-ready static site is `website/public/`. It requires no API keys or backend and shares the real Three.js catalog implementation with the desktop app. All demo artwork is generated locally from fictional concepts; it is not downloaded from game stores.

## GitHub Pages

After approving the name, license, privacy and asset policy, make the repository public if desired and enable GitHub Pages with GitHub Actions as the source. Run the **Deploy landing page** workflow manually. It publishes only the static website, not cached user artwork, installers or credentials. The URL depends on the final repository name and Pages settings.

## Windows preview release

1. Verify installed Steam paths, manual executables, keyboard/mouse controls, imports, cache migration and real controller input (including Sunshine/Moonlight).
2. Run `npm ci`, `npm test`, `npm run dist:win` on a Windows machine, then install and test the generated .exe.
3. Review any unsigned-installer security warning; do not claim signing or a verified release until tested.
4. Update the package version and create `docs/releases/v<version>.md`. The **Windows preview release** workflow builds the installer/portable files on Windows and publishes the version to GitHub Releases with SHA-256 checksums. Existing tags are not overwritten.
5. Verify the release files are accessible before sharing downloads.

The existing internal package name, executable name and application ID are retained so existing shortcuts and Sunshine configuration are not broken. Existing user profiles are reused without moving or deleting files.

## Pre-publication checklist

- [ ] Approve the name (preliminary search is not trademark clearance).
- [ ] Confirm MIT licensing with the project owner.
- [ ] Review all source and history for secrets or assets that cannot be redistributed.
- [ ] Review third-party provider terms, especially artwork cache rights, usage limits and non-commercial requirements.
- [ ] Test real Windows installer, Moonlight and API requests.
- [ ] Make repository public and deploy landing.
- [ ] Publish a preview installer and release notes.

GameKeepsake preserves the *experience* of a physical collection; it does not archive game binaries, bypass DRM, or guarantee access to games after a storefront closes. Game licenses remain governed by their respective stores and publishers.
