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

## Model record

Codex, GPT-6 family. Precise variant and reasoning-effort settings were not visible to verify. No model switching is claimed. Coding, review and browser inspection were Codex-assisted. Programmatic checks handle repeat verification. All examples and test data are fictional. No interviews or independent user testing were conducted.
