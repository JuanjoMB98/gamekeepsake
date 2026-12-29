# Contributing to GameKeepsake

GameKeepsake celebrates physical game collections through a simple, local-first PC launcher. Contributions that improve its reliability, visual fidelity, accessibility and platform support are welcome.

## Development

- Use a recent Node.js LTS and npm. Windows 10/11 is the desktop target.
- Install dependencies with `npm ci`.
- Run `npm test` and `npm run build` before submitting changes.
- For the website: `npm run build:site`, then `npm run preview:site`.
- Open an issue before making large design changes or integrating a new provider.

## Pull requests

Explain the problem, approach and test results. Keep changes focused. For a provider integration, document its API, required credentials, rate limits, privacy impact and failure behavior. Never commit API keys, personal game libraries, cached art, screenshots from personal accounts or third-party game assets. The demo collection uses original programmatically generated fictional artwork.

The project is licensed under MIT; contributions are intended to be made under the same license. Third-party dependencies and game artwork retain their own licenses and rights.
