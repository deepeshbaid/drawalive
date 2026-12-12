# DrawAlive

Draw a character and play a star-collecting platform game with it. Test the paper cutout, hand-drawn platforms, responsive controls and local co-op.

Run npm ci with Node 24+, npm test, npm run build and npm run e2e. Use npm run format. Install Chromium with npx playwright install chromium in CI. Browser tests use installed Chrome locally.

- Keep the first interaction obvious on touch devices and with a keyboard. Preserve the instant demo.
- Browser processing only. No logins, paid APIs, analytics or uploading personal content. Ask for device permissions only after an explicit action.
- Keep test fixtures fictional. Validate imported data, bound resource use and provide clear errors.
- Document limitations, test evidence, actual model information and outcomes in CODEX-EVIDENCE.md. Do not fabricate user studies or model settings.
- Deploy only the generated dist directory after checks pass.
