# DrawAlive · Codex evidence pack

[Try the release](https://deepeshbaid.github.io/drawalive/) · [Commit history](https://github.com/deepeshbaid/drawalive/commits/main/) · [CI and release history](https://github.com/deepeshbaid/drawalive/actions)

## Understand and plan

DrawAlive turns an original sketch into a tiny platform adventure. Draw on the pad, cut a character out of a photo of light paper, or start with the scarf-wearing cat.

Codex converted the brief into [first-use goals](docs/brief.md) and [repository instructions](AGENTS.md). The design uses an instant example and browser-side processing to make evaluation possible without personal data.

## Build and test

Cordoned off state and calculations from browser interactions in [source](src). Codex wrote the app, exercised it through browser automation, inspected screenshots and ran the [test suite](test).

A fixed time step, jump buffering and one-way ledges keep the character controllable. A deterministic player finishes each world with only directional and jump inputs. Tests also cover paper boundaries, landing, co-op scoring, respawn and invalid geometry. The browser test draws on the pad, plays, saves a game and opens the exported file with networking disabled to compare the actual character pixels.

## Review

Testing smaller layouts put the playground above the editor on phones. Step numbers were hidden there to avoid implying the wrong order. The compact layout shortens the header on short desktops. No network service interprets the drawing.

Paper removal uses a border flood fill and works best on evenly lit, plain paper. Drawings become a single moving sprite with animated feet. Two-player mode needs a shared keyboard. Reloading loses unsaved edits. The portable file includes the artwork and level data, never the original upload. Use artwork you can share.

## Document, ship and automate

[Setup and walkthrough](README.md) · [Desktop screenshot](docs/preview.png) · [Phone viewport](docs/phone.png) · [Workflow](.github/workflows/site.yml)

GitHub Actions repeats unit tests, the production build and Playwright checks for pull requests and pushes to main. Only a passing main build is eligible for deployment. The live site is a static build with no application server.

## Learning games and big screen

**Understand and plan.** The follow-up request was to let a child practise maths and puzzles with their own character, including on a large display. We chose untimed rounds, three levels per game, a useful hint after incorrect maths answers and a locally generated keepsake. No learning outcomes have been measured.

**Build and test.** Codex added [problem and puzzle generation](src/puzzles.js), [game interactions](src/learn.js), [responsive layouts](src/learn.css) and [PNG badges](src/badge.js). Maze generation builds a spanning tree and places stars on the route to the far corner. The current suite has 19 unit checks and 19 browser scenarios. [Generation tests](test/puzzles.test.js) check question ranges, choices, pairing, reachability and routes. [Playwright](test/learn.spec.js) finishes games, retries a mistake, downloads a badge and reopens a hand-drawn hero in an offline maths game.

**Review.** Initial big-screen checks exposed vertical overflow on 1080p and 4K displays. After adjusting scaling, Codex measured all five games at twelve simulated viewport sizes and inspected screenshots. Tests cover a browser with fullscreen disabled. Device mirroring, physical TVs and real children were not tested.

**Document, ship and automate.** The [guide](README.md) includes [Number Hop](docs/number-hop.png), [Star Maze](docs/maze.png) and [a badge](docs/badge.png). The existing Pages workflow repeats the expanded suite before publishing the same public URL.

## Explaining the games to families

Codex added a [family guide](https://deepeshbaid.github.io/drawalive/#learning) with an example counting question, a live copy of the drawing and five choices linking practice skills to gameplay. The [browser test](test/about.spec.js) checks drawing updates, navigation, mobile width, preserving the current maths hint and pausing Star Run. The guide was inspected in [desktop](docs/learning.png) and [phone](docs/phone.png) layouts and opened from an offline game file. These checks verify app behaviour. The examples describe practice opportunities without claiming measured educational benefits.

## Drawing studio and music

**Understand and plan.** The goal was to make a character easier to draw, provide optional AI enhancement and add music the player can stop. The design keeps artwork local and asks before replacing a sketch.

**Build.** Codex implemented [touch and pointer tools](src/tools.js), [region fill and cleanup](src/ink.js), an [enhancement preview](src/boost.js) and an [original 16-bar tune](src/music.js). The note button controls a Web Audio loop independently of the game effects. The paint bucket visits four-connected pixels and refuses to flood the open transparent background.

**Runtime model.** A [training script](scripts/train.js) generated 360,000 synthetic patches of edges, corners, strokes and curves with noise. The [small neural network](src/network.js) uses 25 inputs, 12 hidden units, one output and [325 learned parameters](src/ink-model.json). It estimates clean centre coverage from a 5 × 5 window. A separate seeded set of 20,000 generated examples gave mean squared error of 0.02388 for the noisy centre and 0.00939 for the prediction. The metric describes synthetic patches only. No children's drawings were used in training or evaluation. The colouring and sticker styles use deterministic canvas operations.

**Test and review.** [Unit checks](test/studio.test.js) cover containment, colour replacement, synthetic edges and the audio signal. [Browser checks](test/studio.spec.js) exercise shapes, colour picking, touch emulation, preview, undo, a saved hero with networking disabled, and music switching in big-screen mode. Keyboard checks cover Ctrl+Z and Command+Z, cancelling an in-progress stroke and keeping pad edits intact while a dialog or the game has focus. The tests also caught an invalid ellipse call. The undo check requires exact alpha and allows one unit of rounding for translucent RGB values. The offline check compares every channel to an independent PNG decode. No physical speaker or touchscreen testing was performed.

**Document, ship and automate.** See the [robot preview](docs/enhance.png) and [drawing instructions](README.md). The Pages workflow includes the new tests and bundles the weights into the offline release.

## Moving pieces on the drawing pad

The original pad flattened every stroke, so placing a new arm over a body made it impossible to adjust the arm independently. [The editor](src/pieces.js) keeps cropped images in drawing order and shares their pixels across move and undo operations. It checks enclosed areas so the centre of an unfilled shape is draggable. Selection outlines sit outside the canvas used for the games. [The thumbnail strip](docs/select.png) makes covered parts accessible.

[Browser tests](test/move.spec.js) cover dragging, stacking, keyboard positioning, group movement, edge limits, cancellation, Undo, thin lines, touch emulation and an offline save with a completely covered piece. Saved games include covered pixels, so review the pieces before sharing. Starters, uploads and applied enhancement previews each form one image. Undo can recover the separate pieces after enhancement in the current session.

## Model record

Codex, GPT-6 family. Precise variant and reasoning-effort settings were not visible to verify. No model switching is claimed. Coding, review and browser inspection were Codex-assisted. Programmatic checks handle repeat verification. All examples and test data are fictional. No interviews or independent user testing were conducted.
