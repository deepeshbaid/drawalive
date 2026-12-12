# DrawAlive

DrawAlive turns an original sketch into a tiny platform adventure. Draw on the pad, cut a character out of a photo of light paper, or start with the scarf-wearing cat.

[Open DrawAlive](https://deepeshbaid.github.io/drawalive/) · [Codex evidence pack](CODEX-EVIDENCE.md) · [Checks and deployments](https://github.com/deepeshbaid/drawalive/actions)

![DrawAlive in a desktop browser](docs/preview.png)

## Try it

1. Select **Play now**. Hold the left or right arrow and jump with Space. On a phone hold a direction and tap Jump.
2. Collect three stars and reach the flag. Try each of the three courses. A fall returns you to the start with your collected stars.
3. Choose **Draw new**, or upload a PNG, JPEG or WebP under 15 MB. Adjust paper removal before accepting the preview.
4. In Edit level drag to add a platform. Two players can share a keyboard with arrows for P1 and A, D and W for P2.
5. Use **Save game** in the production build. Open the resulting HTML in a desktop browser to play with the drawing and levels offline. Only open files from trusted people.

## Local setup

Use Node.js 24 or 26 and npm. No paid keys or user accounts are needed.

```sh
git clone https://github.com/deepeshbaid/drawalive.git
cd drawalive
npm ci
npm run dev
```

Open the URL printed by Vite. For production behavior run `npm run build` then `npm run preview`. Deploy the generated dist folder. The GitHub Actions workflow builds and publishes main to Pages after checks pass.

Run `npm test` for the pure logic. Run `npm run build` before `npm run e2e` for Playwright. Local browser tests use Google Chrome. Without Chrome install Chromium via `npx playwright install chromium` and set CI=true. Dependency notices are included in index.html.

## Limits and privacy

Paper removal uses a border flood fill and works best on evenly lit, plain paper. Drawings become a single moving sprite with animated feet. Two-player mode needs a shared keyboard. Reloading loses unsaved edits. The portable file includes the artwork and level data, never the original upload. Use artwork you can share.
