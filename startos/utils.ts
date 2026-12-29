/* ── upstream release ──────────────────────────────────────────────────────
 *
 * z0d, the z0 node, from the project's Linux release archive. Version, commit
 * and SHA256 move together or not at all; the Dockerfile checks the download
 * against the hash and fails if they disagree.
 *
 * How the hash was established: downloaded the archive and recomputed its
 * SHA256, then compared it with the release's SHA256SUMS asset and with the
 * digest GitHub reports for the asset. All three agreed. The archive's own
 * SHA256SUMS also matches every file in it, and its BUILDINFO names
 * `z0Commit`, which is what the v2.0.0 tag resolves to.
 *
 * NOT established: who built it. Upstream does not sign its releases
 * (docs/known-limitations.md says so), so there is no key to verify. This
 * proves the transfer, not authenticity.
 */
export const z0Version = '2.0.0'
export const z0Commit = '20fab195effe76dfc430fc8752f24ac05197c03a'
export const z0Sha256 =
  'b372ee224bdf0e0fd1cca10ca16be81478124a88c6c6659538f7078e4f04cc93'

/* The mainnet seeds, each pinned to its P2P identity, from examples/main.env
 * in the release archive. A seed that shows another identity is refused. */
export const seeds = [
  'seed1.z0.network:9931#046abab4f4ff9fd8d494b9a8edee4dae69d51da753406020c064d5b470fcfe43',
  'seed2.z0.network:9931#45afacfa78de89d4cdebde41898beedc074e0b4a9027f25534728162dac4ef08',
  'seed3.z0.network:9931#4e7e82b8f015d75876fedfc2a20dbac540831b00aadfde2646dfce06d9504bad',
] as const

/* ── ports: upstream's own mainnet ports ─────────────────────────────────── */
export const rpcPort = 9930
export const p2pPort = 9931

/* ── volumes and paths ─────────────────────────────────────────────────────
 *
 * `main`   store.json and z0d's data directory (z0d/).
 * `public` only what dependents may read: the RPC token.
 *
 * They are separate because a read-only mount still exposes everything on it,
 * and z0d's data directory holds the node's P2P identity key.
 */
export const mainVolumeId = 'main'
export const publicVolumeId = 'public'
export const mountpoint = '/data'
export const publicMountpoint = '/public'
export const chainSubdir = 'z0d'

/* ── ids ───────────────────────────────────────────────────────────────────
 *
 * A PUBLISHED API. The mining package imports these to find the RPC, read the
 * token and depend on the health checks. Renaming one breaks that package.
 */
export const mainHostId = 'main'
export const rpcHostId = 'rpc'
export const rpcInterfaceId = 'rpc'
export const p2pInterfaceId = 'p2p'

/* The token's file name on the `public` volume. A new token is written on
 * every start, so a dependent reads it on every call and never caches it. */
export const rpcTokenFile = 'rpc-token'

export const healthCheckIds = {
  node: 'z0d',
  sync: 'sync',
} as const

export const imageId = 'z0'
