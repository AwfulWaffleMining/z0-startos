import { storeJson } from '../fileModels/store.json'
import { sdk } from '../sdk'

/** Writes store.json on install and fills missing keys on every init. */
export const seedFiles = sdk.setupOnInit(async (effects) => {
  await storeJson.merge(effects, {})
})
