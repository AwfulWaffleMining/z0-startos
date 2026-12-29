<p align="center">
  <img src="icon.svg" alt="z0 Logo" width="21%">
</p>

# z0 on StartOS

> Everything not listed in this document should behave the same as upstream z0.
> If a feature, setting, or behavior is not mentioned here, the upstream
> documentation is accurate and fully applicable — see the Documentation
> section of `instructions.md` for links.

A [z0](https://github.com/z0-Network/z0) mainnet full node running `z0d`. It
verifies the chain and relays blocks and payments.

**This package is a node only.** It has no wallet, no staking and no mining
pool. Nothing here holds keys to funds, and no feature assumes a local wallet
exists.

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

One container, `z0`, runs the official `z0d` release binary in the foreground.

| Property      | Value                                                                               |
| ------------- | ----------------------------------------------------------------------------------- |
| Image         | Custom `Dockerfile`: `debian:trixie-slim` plus the upstream release binary          |
| Architectures | x86_64 only: upstream publishes no other Linux binary                               |
| Entrypoint    | `docker_entrypoint.sh` prepares the data directory, then replaces itself with `z0d` |
| Extra tools   | `curl`, used by the sync health check                                               |

The image is not built from source. The pinned version, commit and SHA256 live
in `startos/utils.ts`, and the build fails if the download does not match.
Upstream does not sign its releases, so nothing proves who built the binary.

## Volume and Data Layout

Two volumes: one for the node, and one holding only what other packages may read.

| Volume   | Path in container   | Contents                                                                  |
| -------- | ------------------- | ------------------------------------------------------------------------- |
| `main`   | `/data/store.json`  | Package settings                                                          |
| `main`   | `/data/z0d/`        | z0d's data directory: chain, peer list, P2P identity, proof keys, genesis |
| `public` | `/public/rpc-token` | A copy of the RPC token, mode 0600                                        |

## File Models

`store.json` is the only modelled file. It holds `shareRpc` and is written by
the Settings action; missing keys are filled on every init.

`z0d` is configured entirely by arguments. An optional
`/data/z0d/z0d.json`, upstream's own config file, is neither written nor
removed by this package.

The entrypoint refreshes `payment-suites/`, `stake-suites/` and `epoch-roots/`
from the image on every start, because they must match the release. It writes
`genesis.json` once and refuses to start if the stored one differs.

## Dependencies

None.

## Network Access and Interfaces

The peer port is always bound; the RPC is bound only on request.

| Interface | Id    | Type | Port | Bound                     |
| --------- | ----- | ---- | ---- | ------------------------- |
| Peer      | `p2p` | p2p  | 9931 | Always                    |
| RPC       | `rpc` | api  | 9930 | Only when Share RPC is on |

With Share RPC off, `z0d` listens for RPC on `127.0.0.1` and no other package
can reach it, even when the node is running and synced.

**RPC format:** HTTP POST of `{"method":"…","params":{…}}` with the header
`Authorization: Bearer <token>`. It is not JSON-RPC: the answer is
`{"result":…}` or `{"error":"…"}`. A missing or wrong token gets HTTP 401.

**RPC token:** the entrypoint writes a new one on every start and copies it to
the `public` volume. A package on this server mounts that volume read-only and
reads the file on every call. There is only one level of access: a holder of
the token can also call `stop`, which ends the node.

Upstream's tokenless light-wallet listener (`--public-rpc`) and its mining
pool are not enabled.

## Installation and First-Run Flow

There is nothing to set up. The node starts syncing from the first block and
verifies the whole chain; upstream has no snapshot sync for a node.

## Actions

One action.

### Settings (`config`)

- **When to run it:** another package on this server needs this node.
- **What it changes:** `shareRpc` in `store.json`, which moves the RPC listener
  to all interfaces and binds the `rpc` interface.
- **Cost:** restarts the node; no resync.
- **Repeat safety:** idempotent.

The action id and its field `shareRpc` are a published API: a dependent package
may raise a task against it with the field prefilled.

## Tasks

None.

## Health Checks

Two checks. Both ids are a published API.

| Id     | Name       | What it reports                 |
| ------ | ---------- | ------------------------------- |
| `z0d`  | Node       | The RPC port is listening       |
| `sync` | Chain Sync | Synced, or progress (see below) |

**`z0d`.** The RPC opens only after the node has read its stored blocks back,
which takes longest after an update that changes the block rules.

**`sync`** reads `getstallreport`. `z0d` has no headers-first sync and never
reports the network's height, so the check goes by the age of the newest
block. In this order:

- No answer → starting.
- `finality_conflict` is set → **failure**. The node has stopped following any
  chain, and a restart does not clear it. Keep the data and follow upstream's
  instructions.
- No peers → "Looking for peers".
- Newest block at most 15 minutes old → synced.
- Height unchanged for 30 minutes → **failure**, "Stuck". The usual cause is a
  network upgrade this release does not know: update the package.
- Otherwise → "Syncing: block N of about M". M is an estimate from the age of
  the newest block at 30 seconds a block.

`z0d`'s own `stalled` flag is deliberately not used: it is also true on a node
that is only syncing or is not being fed parent-chain headers for mining.

## Backups and Restore

Only `store.json` is backed up. The chain, proof keys, peer list, P2P identity
and RPC token are excluded, so a restored node syncs again from the first block
under a new P2P identity.

## Limitations and Differences

- **Mainnet only, x86_64 only.**
- **No wallet and no staking.** Use upstream's wallet on another device.
- **Network upgrades are mandatory.** An old release stops following the chain
  at the upgrade height. Upstream had two in its first weeks.
- **The RPC token is new on every start.** Upstream keeps one token for good.
- **`getblocktemplate` needs a `payout` address in every call.** The node
  stores none. Parent-chain headers also have to be submitted to the node
  before blocks can be mined.
- **Outbound peers can take a few minutes to find.** Many public nodes are full.

---

## Quick Reference for AI Consumers

```yaml
package_id: z0
image: z0 # custom Dockerfile, official z0d release binary
architectures: [x86_64]
subcontainers: [z0]
volumes:
  main: /data
  public: /public
file_models:
  - /data/store.json
startos_managed_env_vars: []
dependencies: none
interfaces:
  p2p: { type: p2p, port: 9931 }
  rpc: { type: api, port: 9930 } # only when shareRpc is on
actions:
  - config
tasks: []
health_checks:
  - z0d
  - sync
rpc_auth: Bearer token at /public/rpc-token (volume public), new on every start
```
