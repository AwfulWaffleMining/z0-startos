import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

/** Package settings. z0d takes everything it needs as arguments. */
export const storeJson = FileHelper.json(
  { base: sdk.volumes.main, subpath: 'store.json' },
  z.object({
    /** Listen for RPC on all interfaces and bind the `rpc` interface. */
    shareRpc: z.boolean().catch(false),
  }),
)
