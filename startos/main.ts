import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  chainSubdir,
  healthCheckIds,
  imageId,
  mountpoint,
  p2pPort,
  publicMountpoint,
  rpcPort,
  rpcTokenFile,
  seeds,
} from './utils'

/* z0's block target. Used only to estimate how far behind the node is. */
const BLOCK_SECONDS = 30

/* The tip counts as current while its newest block is at most this old. It is
 * upstream's own limit for calling a mining lane late: ten times the 90 s each
 * of the three lanes aims at. */
const FRESH_SECONDS = 900

/* Behind, with peers, and no new block for this long: something is wrong. */
const STUCK_MS = 30 * 60_000

/* What this package reads of z0d's `getstallreport`. */
type Report = {
  height: number
  tip_time: number
  now: number
  finality_conflict: unknown
  peers: { inbound: number; outbound: number } | null
}

/* Runs inside the container, which ships curl for it. The token is read fresh
 * on every probe because it changes on every start. No interpolated input. */
const REPORT_SCRIPT = `curl -s --max-time 10 -H "Authorization: Bearer $(cat ${publicMountpoint}/${rpcTokenFile})" -d '{"method":"getstallreport","params":{}}' http://127.0.0.1:${rpcPort}/`

export const main = sdk.setupMain(async ({ effects }) => {
  console.info(i18n('Starting the z0 node'))

  // Restarts the node when the setting changes.
  const shareRpc = await storeJson.read((s) => s.shareRpc).const(effects)

  const sub = await sdk.SubContainer.of(
    effects,
    { imageId },
    sdk.Mounts.of()
      .mountVolume({
        volume: sdk.volumes.main,
        subpath: null,
        mountpoint,
        readonly: false,
      })
      .mountVolume({
        volume: sdk.volumes.public,
        subpath: null,
        mountpoint: publicMountpoint,
        readonly: false,
      }),
    imageId,
  )

  const readReport = async (): Promise<Report | null> => {
    try {
      const res = await sub.exec(['sh', '-c', REPORT_SCRIPT], {
        timeout: 20_000,
      })
      if (res.exitCode !== 0) return null
      const r = JSON.parse(String(res.stdout ?? ''))?.result
      return typeof r?.height === 'number' &&
        typeof r?.tip_time === 'number' &&
        typeof r?.now === 'number'
        ? r
        : null
    } catch {
      return null
    }
  }

  let lastHeight = -1
  let lastGrowth = Date.now()

  return sdk.Daemons.of(effects)
    .addDaemon(healthCheckIds.node, {
      subcontainer: sub,
      exec: {
        command: [
          'docker_entrypoint.sh',
          '--network',
          'main',
          ...seeds.flatMap((s) => ['--seed', s]),
          `${mountpoint}/${chainSubdir}`,
          `${shareRpc ? '0.0.0.0' : '127.0.0.1'}:${rpcPort}`,
          `0.0.0.0:${p2pPort}`,
        ],
        /* z0d finishes the block it is writing before it exits. Upstream
         * allows two minutes; do not shorten this. */
        sigtermTimeout: 300_000,
      },
      ready: {
        display: i18n('Node'),
        /* The RPC opens only after z0d has replayed its stored blocks, which
         * takes longest on the first start after an update. */
        gracePeriod: 900_000,
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, rpcPort, {
            successMessage: i18n('The node is running'),
            errorMessage: i18n(
              'The node is starting. After an update it first checks its stored blocks again',
            ),
          }),
      },
      requires: [],
    })
    .addHealthCheck(healthCheckIds.sync, {
      ready: {
        display: i18n('Chain Sync'),
        trigger: sdk.trigger.statusTrigger(30_000, {
          starting: 10_000,
          failure: 15_000,
        }),
        fn: async () => {
          const r = await readReport()
          if (!r) {
            return {
              result: 'starting' as const,
              message: i18n('Waiting for the node to answer'),
            }
          }

          const height = String(r.height)
          if (r.height !== lastHeight) {
            lastHeight = r.height
            lastGrowth = Date.now()
          }

          /* z0d stops following any block while this is set, and it survives a
           * restart. Upstream's instructions are to keep the data. */
          if (r.finality_conflict) {
            return {
              result: 'failure' as const,
              message: i18n(
                'The node found two conflicting final checkpoints and stopped at block ${height}. Do not mine or uninstall; check the z0 project for instructions',
                { height },
              ),
            }
          }

          if (!r.peers || r.peers.inbound + r.peers.outbound === 0) {
            return {
              result: 'loading' as const,
              message: i18n(
                'Looking for peers at block ${height}. Many nodes are full, so this can take a few minutes',
                { height },
              ),
            }
          }

          /* z0d has no headers-first sync and reports no network height, so
           * there is nothing to compare `height` with. The age of the newest
           * block is the signal: every block carries its time. */
          const age = r.now - r.tip_time
          if (age <= FRESH_SECONDS) {
            return {
              result: 'success' as const,
              message: i18n('Synced at block ${height}', { height }),
            }
          }

          /* The end of a sync and a node left behind by a network upgrade both
           * show an old tip. Only growth tells them apart. */
          if (Date.now() - lastGrowth > STUCK_MS) {
            return {
              result: 'failure' as const,
              message: i18n(
                'Stuck at block ${height}. Update this package if an update is available: z0 network upgrades leave old versions behind',
                { height },
              ),
            }
          }

          const tip = r.height + Math.floor(age / BLOCK_SECONDS)
          return {
            result: 'loading' as const,
            message: i18n(
              'Syncing: block ${height} of about ${tip} (${pct}%)',
              {
                height,
                tip: String(tip),
                pct: ((r.height / tip) * 100).toFixed(1),
              },
            ),
          }
        },
      },
      requires: [healthCheckIds.node],
    })
})
