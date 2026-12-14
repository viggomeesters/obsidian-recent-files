# Contributing

Open an issue first for anything larger than a small fix, so we can agree on the approach.

## Check

One command runs everything a change must pass: the manifest and version rules, the build, the tests and the official Obsidian lint.

```bash
npm ci
./scripts/check.sh
```

It needs Node.js 22.18 or later. `npm run build` alone writes `main.js`.

Enable the pre-push hook once per clone so the check runs before every push:

```bash
git config core.hooksPath .githooks
```

GitHub Actions is not in use for this repository. After pushing a branch, the maintainer runs:

```bash
./scripts/ci-local.sh
```

It clones the pushed commit into `~/.cache/obsidian-recent-files/ci/`, runs `./scripts/check.sh` there and reports the result on the commit as the status `ci/local`. A pull request merges only when its head commit has that status green. The script runs the commit's own code on the maintainer's machine, so it only accepts the head of a branch in this repository.

## Rules

- One purpose: the list of recently opened files. No settings, and no runtime dependencies (`dependencies` in `package.json` stays empty): only the Obsidian API, plain DOM and CSS.
- The view draws from path lookups only; never add a vault listing or a file read (see [how it works](docs/how-it-works.md)).
- List rules live in `src/list.ts`, free of Obsidian, with tests in `test/`.
- TypeScript without `any`. UI text is English. No network access, no telemetry.
- Do not name a view method after an internal one of Obsidian's `View` (`open`, `close`, `load`): it silently replaces it.

## Screenshots

The images in `docs/images/` are real captures from a test vault with made-up notes; see [docs/screenshots.md](docs/screenshots.md) to make them again.
