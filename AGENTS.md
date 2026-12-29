# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

**Start every task at the recipe index** — `../start-technologies/projects/start-sdk/docs/src/recipes.md`.
A package you reach by grepping may be non-conformant, and the recipe outranks it. **(inherited)**

Keep `README.md`, `instructions.md` and `UPDATING.md` in sync with your changes. Don't record work in
the repo: no `TODO.md`, `NOTES.md` or `PLAN.md`. Outstanding work belongs in a GitHub issue.
**(inherited)**

Rules marked **(inherited)** were paid for in `litecoin-startos`, `dogecoin-startos`,
`dogeltc-dashboard-startos`, `go-quai-startos` or `zcash-startos`. Do not drop one because this
package has never hit it.

## This repo

- **Verify `z0d` against the pinned tag's source or a running binary, not its docs.** **(inherited)**
- **Keep `z0Version`, `z0Commit` and `z0Sha256` in lockstep.** **(inherited)** `UPDATING.md` has the
  steps.
- **Never imply the release was authenticated.** **(inherited)** Upstream does not sign releases. The
  hash proves the transfer only; `utils.ts` says so. Keep it true.
- **Never add `curl --retry` to the download.** **(inherited)** It restarts into the same partial file.
- **Run `z0d` in the foreground and never shorten `sigtermTimeout`.** **(inherited)**
- **Never judge sync by comparing two heights. (changed shape)** `z0d` reports no headers and no
  network height, so nothing honest exists to compare with. Green comes from the age of the newest
  block. The "about M" figure is an estimate and only fills a message.
- **"Behind and growing" and "behind and not growing" need separate branches. (inherited, changed
  shape)** A node left behind by a network upgrade shows an old tip exactly like one near the end of
  its sync. Only growth tells them apart.
- **Do not use `stalled` or `reasons` from `getstallreport` for health.** They are true on a healthy
  synced node that is not being fed parent headers, because upstream means them for mining pools.
- **The RPC token is replaced on every start, on purpose.** `z0d` would keep one forever. The entrypoint
  writes it before `z0d` starts, and `z0d` uses the file it finds. A dependent must read it on each call.
- **Dependents mount the `public` volume, never `main`.** `main` holds the P2P identity key, and a
  read-only mount still exposes everything on it.
- **The token is full control.** There is no read-only tier, and `stop` ends the node. That is why
  sharing is off by default and says so in `instructions.md`.
- **RPC sharing is a separate opt-in, and dependents must handle it being off.** **(inherited)** The
  node can be running, synced and unreachable.
- **The ids, ports and paths in `startos/utils.ts`, and the `config` action with its `shareRpc` field,
  are a PUBLISHED API.** **(inherited)** The mining package imports them.
- **This package is a NODE.** **(inherited)** No wallet, staking, stratum port or mining imagery, and
  no "pay the node's wallet": there is none. `getblocktemplate` takes the payout per call, so unlike
  Zebra nothing about mining belongs in this node's settings.
- **`docker_entrypoint.sh`: POSIX sh, ShellCheck-clean, every check that can fail a start before the
  first write.** **(inherited)** The `Z0_*` variables exist so it can be tested outside the image.
- **`hardwareRequirements.ram` is in bytes.** `2048` typechecks and requires 2 KB.
- **`getDefaultString` charsets are comma-separated ranges (`'a-z,A-Z,0-9'`).** **(inherited)** Nothing
  here uses one today. Call any generator in a scratch script first.
- **`assets/` must contain at least one file, and `package-lock.json` must be committed.** **(inherited)**
- **`icon.svg` is upstream's own mark**, from `packaging/desktop/z0-wallet.svg`. Its light tile gives it
  contrast on a dark UI.
- **`startos/i18n/dictionaries/default.ts` is generated: `npm run i18n`.** **(inherited)** Ids are only
  ever appended. Run `npm run i18n:check` after any change.

CI validates what no local check does: the type check, lint and bundle can all pass while the Docker
build or `start-cli s9pk pack` fails. **(inherited)**
