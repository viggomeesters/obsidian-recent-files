# Agent notes

- Obsidian plugin in TypeScript, bundled with esbuild into `main.js` (not tracked). Plugin id `recently-opened`; it replaces the community plugin `recent-files-obsidian` in the maintainer's vault.
- One purpose: a sidebar list of the most recently *opened* files. Newest *created or changed* files are another plugin (`obsidian-newest-files`); do not merge the two.
- No settings and no runtime dependencies: `dependencies` in `package.json` stays empty; only the Obsidian API, plain DOM and CSS.
- The one check: `./scripts/check.sh` (shared `check-obsidian.sh`: manifest, versions, build, `node --test`, official lint). The pre-push hook runs it too.
- List rules live in `src/list.ts`, free of Obsidian, and are tested in `test/`. The view draws from path lookups only; see `docs/how-it-works.md`.
- TypeScript without `any`. Do not name a view method after an internal method of Obsidian's `View` (`open`, `close`, `load`).
- UI text in English. No network access, no telemetry.
- Work goes Issue → branch → pull request → merge. GitHub Actions is not in use: push the branch and run `./scripts/ci-local.sh`, which reports the `ci/local` status; merge on green. Add no workflows.
- Releases and the community submission only on the maintainer's instruction: `RELEASING.md`.
