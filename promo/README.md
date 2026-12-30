# Launch film — GameKeepsake

24-second English launch short, with Spanish subtitles on the website. Original fictional game artwork; the 3D models and textures are drawn with the project's own Three.js catalog rather than a mock-up. Headlines, camera framing and transitions are editorial animation, not extra application features.

## Rebuild

- Node.js, npm, FFmpeg (libx264), Chromium and Playwright.
- Install project dependencies, then `npm install --no-save playwright` and `npx playwright install chromium`.
- Run `node promo/render.cjs /tmp/keepsake-silent.mp4` from the repository. Set CHROMIUM_PATH / PLAYWRIGHT_MODULE if using a custom browser/Playwright installation. PROOF=1 produces chapter proof frames in /tmp.
- Reuse the shipped original score from the delivered MP4: `ffmpeg -i website/media/gamekeepsake-promo.mp4 -vn -c:a copy /tmp/keepsake-score.m4a`. Then mux the rebuilt silent edit with that audio (`ffmpeg -i /tmp/keepsake-silent.mp4 -i /tmp/keepsake-score.m4a -c copy -movflags +faststart -shortest website/media/gamekeepsake-promo.mp4`).

The film timeline is in `film.js`, the canvas/layout in `index.html`. The output is web-optimized at 960 × 540 and 24 fps (12 source frames/s).

## Creative credits

- Direction and motion workflow: [Cinetic Studio](https://github.com/Leonxlnx/cinetic), MIT, by Leon Lin. Followed its motion-design, product-directing and export guidance using the project renderer with a deterministic clock; no Cinetic launch-film footage or music was reused.
- Game artwork: original fictional examples from `website/demo-art.js`.
- Music: original AI-generated instrumental made for this launch with OpenAI Sound. No third-party recordings.
- GameKeepsake: JuanjoMB98.
