# DrawAlive

DrawAlive turns an original sketch into the hero of five games. Draw on the pad, cut a character out of a photo of light paper, or start with the scarf-wearing cat.

[Open DrawAlive](https://deepeshbaid.github.io/drawalive/) · [Codex evidence pack](CODEX-EVIDENCE.md) · [Checks and deployments](https://github.com/deepeshbaid/drawalive/actions)

![DrawAlive in a desktop browser](docs/preview.png)

## Try it

1. Select **Play now**. Hold the left or right arrow and jump with Space. On a phone hold a direction and tap Jump.
2. Collect three stars and reach the flag. Try each of the three courses. A fall returns you to the start with your collected stars.
3. Choose **Draw new**, or upload a PNG, JPEG or WebP under 15 MB. Adjust paper removal before accepting the preview.
4. In Edit level drag to add a platform. Two players can share a keyboard with arrows for P1 and A, D and W for P2.
5. Use **Save game** in the production build. Open the resulting HTML in a desktop browser to play with the drawing and levels offline. Only open files from trusted people.

## Make a hero and add music

1. Select **Draw new → Shapes**. Tap to stamp a shape or drag to size it. An oval, rectangle, triangle, star, heart and straight line are available. Check **Solid** to fill a shape as you draw it.
2. Select **Fill**, pick a swatch or the rainbow colour picker, and tap inside an outline. Close any gaps first. A tap on the open transparent background leaves it clear so the game can cut out the character.
3. Choose **Select** and drag a shape or pen stroke. Pick a thumbnail below the pad to reach a covered piece. Use **To front** or **To back** to change the order. Turn on **Multi**, select several thumbnails and drag any selected piece to move them together. Arrow keys move the selection one pixel at a time. Hold Shift for ten pixels.
4. Open **AI enhance** to compare your original with a preview. **Clean lines** uses a small neural network running in your browser to smooth local edges. **Colour in** adds colours to closed, empty areas. **Sticker** adds shading and a white border. These last two effects use drawing algorithms. Applying a preview joins the pieces. Undo restores them.
5. Press **Ctrl+Z** (⌘Z on Mac) in the drawing pad to undo the last edit. During a stroke or drag, the shortcut cancels that action. The pad keeps up to 16 edits.
6. Toggle the music note for an original looping tune. Music starts off and stops while the tab is hidden. The speaker controls game sounds separately. Big screen has its own music switch.

![Select a part of a robot and drag it into place](docs/select.png)

![A robot drawn using the shapes and pen, with the local sticker preview](docs/enhance.png)

The model uses synthetic training examples and works offline in saved games. It only works on local edge detail. It may soften fine strokes or have little effect on clean shapes. It cannot invent missing details. To reproduce the weights and synthetic evaluation, run `node scripts/train.js` and `npm run format`. The model comes bundled with the app, so training is optional.

## Learn with your hero

Open [How kids learn](https://deepeshbaid.github.io/drawalive/#learning) to see your drawing in a counting activity you can try together. Choose a skill there to open its game, or pick a game above the playground. **Big screen** fills the browser and requests fullscreen where supported. Choose Exit or press Esc to get back to the drawing pad. For a TV or projector, mirror or connect a computer and use the computer keyboard. The app has no built-in casting or TV remote integration.

| Game | How to play |
| --- | --- |
| Star Run | Jump across three worlds. This is the original platform game with co-op and editable levels. |
| Number Hop | Pick one of three answers and watch the hero jump. Start with addition to 10 or try mixed addition and subtraction to 20 or 100. |
| Times Trail | Practise the 2, 5 and 10 tables, then multiplication through 10 or multiplication and exact division through 12. |
| Star Maze | Follow the highlighted paths to three stars. Swipe one step, tap a neighbouring tile or use the arrows. Hint points to the next turn. |
| Twin Hunt | Flip cards and match pairs of your heroes by symbol. Hint shows the hidden cards briefly. Choose 3, 6 or 8 pairs. |

Use the selector below each learning game to change difficulty. In maths, tap the answer, use arrows and Enter, or press 1–3 for the left, middle or right choice. Hints show counters, crossed-out units or rows. Wrong guesses cost no stars. The four learning games have no timer. Complete a round and choose **Save badge** to download a PNG with your hero.

**Save game** includes every drawing piece (even ones covered by other pieces), platform edits, game selection and current difficulty. Learning games begin fresh rounds when reopened or switched. Old downloads keep their original code. Create a new download to include these games.

![Number Hop in big-screen mode](docs/number-hop.png)

[Star Maze preview](docs/maze.png) · [Example badge](docs/badge.png)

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

Paper removal uses a border flood fill and works best on evenly lit, plain paper. Starters and uploads each move as one piece. A fill inside a closed shape travels with it. A fill enclosed by several strokes can become a separate piece. The editor supports up to 256 pieces and eight million pixels across their cropped images. During play, drawings become a single moving sprite with animated feet. Two-player mode needs a shared keyboard. Reloading loses unsaved edits. The portable file includes the artwork and level data, never the original upload. Use artwork you can share.
