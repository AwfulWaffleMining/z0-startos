import { sdk } from './sdk'
import { chainSubdir } from './utils'

/**
 * Only store.json is kept. The chain is reproducible from the network, the
 * RPC token is new on every start, and the P2P identity is only worth keeping
 * for a node others have pinned. The node holds no wallet and no funds.
 */
export const { createBackup, restoreInit } = sdk.setupBackups(async () =>
  sdk.Backups.ofVolumes('main').setOptions({ exclude: [`${chainSubdir}/`] }),
)
