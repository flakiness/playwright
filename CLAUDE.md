# fk-playwright

Custom Playwright Test reporter that emits Flakiness.io reports. Single class in `src/playwright-test.ts`. Thin adapter — schema lives in `@flakiness/flakiness-report` (`FK.*` types), helpers in `@flakiness/sdk` (`ReportUtils`, `GitWorktree`, `CIUtils`, CPU/RAM samplers, `writeReport`/`uploadReport`/`showReport`).

## Toolchain

- **pnpm** (not npm/yarn). Use `pnpm install`, `pnpm build`, `pnpm test`.
- Node 20.17+ or 22.9+, Playwright 1.57+ (balanced sharding needs 1.62+ — the `Reporter.preprocess` API).
- Build: Kubik + esbuild (`build.mts`) → ESM, `node20` target, bundled runtime dependencies, then `tsc` for `.d.ts`.

## Invariants — do not break

1. **Never throw from the reporter.** Degrade via `warn()`/`err()` (`[flakiness.io]` prefix) and continue. A reporter that crashes breaks the user's test run. **Sole exception:** balanced-sharding errors in `preprocess` throw on purpose — a shard that silently fell back to Playwright's native sharding would disagree with its sibling shards on the partition, running some tests twice and others never.
2. **Keep it one file.** All reporter logic stays in `src/playwright-test.ts`. Push schema/transport changes upstream to `@flakiness/sdk` instead of growing this repo.
3. **Each Playwright project → one Flakiness "environment".** `FK_ENV_*` env vars get folded into `userSuppliedData` (prefix stripped, lowercased).

## Tests

End-to-end, no mocks. `tests/utils.ts:generateFlakinessReport` writes a fixture project under `/tmp/flakiness-playwright/...`, `git init`s + commits it, runs the real `playwright` CLI via `execSync`, reads the resulting report. New tests in `tests/*.spec.ts` follow this pattern; use `assertCount`/`assertStatus` helpers.

## CI

- Tests run on **ubuntu, macos, windows** via GitHub Actions (`.github/workflows/tests.yml`). Same-repo runs upload the dogfooded report to flakiness.io via OIDC.
- Fork PRs get neither secrets nor an OIDC token, so `tests.yml` runs [`flakiness/authenticate-fork-prs`](https://github.com/flakiness/authenticate-fork-prs) before the tests: in a fork PR it gets a short-lived upload token from flakiness.io and sets `FLAKINESS_ACCESS_TOKEN`, and in every other run it does nothing. It requires **Accept uploads from pull requests from forks** to be enabled in the flakiness.io project's Access settings.

## Releasing

Tag-driven: `pnpm version <bump>` → `git push --follow-tags` → create GitHub Release → CI publishes to npm. Prereleases (`-alpha` etc.) auto-publish to `@next`. Don't `npm publish` manually.
