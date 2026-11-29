# Incremental TypeScript migration — batch 1

## Scope and delivery

Eight JavaScript modules will be replaced, not wrapped or duplicated, across six
stacked PRs: `develop ← ts/01-base ← ts/02-utilidades ← ts/03-cotizaciones ←
ts/04-numpad ← ts/05-user-agent ← ts/06-componentes`.

No runtime, UI, HTTP, calculation, or dependency changes are intended. API client,
user/balance context, authentication, and transactional screens are out of scope.
Global `allowJs` and existing strictness stay unchanged. From PR2, a separate
strict project explicitly includes migrated modules and type contract tests.

## Progress

| Step | Branch               | Status    | Evidence                                                                                                                                                                                  |
| ---- | -------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | `ts/01-base`         | Validated | Global types: zero errors; focused 36/36, coverage 289/289, staging PWA build passed.                                                                                                     |
| 2    | `ts/02-utilidades`   | Validated | Replaced all three originals; strict contracts RED to GREEN; focused 28/28, coverage 312/312; staging PWA build passed. Parent PR #39 CI passed.                                          |
| 3    | `ts/03-cotizaciones` | Validated | Strict quote contracts RED to GREEN; focused 37/37, coverage 327/327; 19,656 differential cases match develop; staging PWA build passed. Parent #40 CI passed.                            |
| 4    | `ts/04-numpad`       | Validated | Replaced JSX with TS; strict hook contracts RED to GREEN; SSR/first-render, touch preference and both toggle directions preserved; focused 12/12, coverage 330/330; staging build passed. |
| 5    | `ts/05-user-agent`   | Validated | Strict agent contracts RED to GREEN; seven browsers plus unknown, null-before-effect and non-normalized standalone; focused 19/19, coverage 339/339; staging build passed.                |
| 6    | `ts/06-componentes`  | Validated | Component contracts RED to GREEN; emitted runtime JSX identical to develop; focused 13/13, coverage 341/341; staging build passed.                                                        |

## Verification protocol

For each branch: global typecheck (and strict migration typecheck from PR2),
focused tests, complete coverage suite, staging build with PWA enabled, then
format/diff/deleted-extension checks. Restore the previous environment after
every staging build. Publish each Spanish PR ready for review against its parent;
never merge, deploy, or force-push automatically.

These are type-only migrations with unchanged markup/styles: no modified visual
screens or states requiring screenshots. Existing render/navigation tests remain
the behavior gate. No test services have been started.

## Execution notes

-   Local full-suite validation uses `--maxWorkers=1`: the initial default-worker
    attempt timed out under resource contention. Serialized tests passed without
    changing assertions or timeouts. Subsequent checks run sequentially.
-   Work proceeds in the existing clean checkout on the requested feature branches;
    no additional worktree or test service is created.

## Conclusion

Six ready-for-review stacked PRs delivered the first TypeScript batch; eight
JavaScript originals are fully replaced. No remaining work in this batch.

## Review fixes (chain top)

A final fresh-context review of the whole chain approved it with two
Important findings, both addressed on `ts/06-componentes` (children were
already cut, so fixes ride at the top instead of requiring force-push
rebases):

-   `TamaguiInput.onChange` is now optional and guarded: the read-only referral
    field renders it without a handler. Regression test RED→GREEN
    (`TypeError: onChange is not a function` reproduced first).
-   `exchangeCalculator` now models resolved inputs as a discriminated union,
    removing every non-null assertion while keeping the runtime identical
    (19,656 differential checks against the original JavaScript still pass).

## Deferred minors (next batch)

Two fresh-context reviews approved the chain; these polish items remain:

-   `exchangeCalculator`: key `CRYPTO_TO_FIATS` on `CryptoCurrency` instead of
    `string`; drop the redundant `cryptoCurrency` overrides in `buildQuote`.
-   `TamaguiInput`: when it joins the strict allow-list, type the `handleOnChange`
    event parameter, and consider an `editable`-discriminated or `Required`-props
    variant so a TS-only caller cannot silently omit a needed handler.
-   `TamaguiInput` props do not type standard HTML attributes (`name`, `type`)
    that untyped JSX callers pass via the `...props` spread.
-   Regression tests for "must not crash" paths should assert the absence of the
    unhandled error explicitly (spy on `console.error` or a window error
    listener) instead of relying on Vitest's run-level error exit.
-   Thicken `NewTabLink` component contracts (`children`, `className`); note the
    commented-out `MediaIcons` JSX passes `target`/`rel`, which the narrowed props
    reject if ever re-enabled.
