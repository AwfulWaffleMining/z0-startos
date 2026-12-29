import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  mainHostId,
  p2pInterfaceId,
  p2pPort,
  rpcHostId,
  rpcInterfaceId,
  rpcPort,
} from './utils'

/**
 * Recipe: "Expose Multiple Interfaces".
 *
 *   p2p  Always bound. Same external port as internal, because z0d advertises
 *        the port it listens on.
 *   rpc  Bound only while "Share RPC" is on, which is also what moves z0d's
 *        listener off loopback. With it off a dependent sees a node that is
 *        running, synced and unreachable.
 */
export const setInterfaces = sdk.setupInterfaces(async ({ effects }) => {
  const receipts = []

  const p2pOrigin = await sdk.MultiHost.of(effects, mainHostId).bindPort(
    p2pPort,
    {
      protocol: null,
      addSsl: null,
      preferredExternalPort: p2pPort,
      secure: { ssl: false },
    },
  )
  receipts.push(
    await p2pOrigin.export([
      sdk.createInterface(effects, {
        name: i18n('Peer'),
        id: p2pInterfaceId,
        description: i18n(
          'Accepts connections from other z0 nodes. Leave this reachable to help the network.',
        ),
        type: 'p2p',
        masked: false,
        schemeOverride: { ssl: null, noSsl: null },
        username: null,
        path: '',
        query: {},
      }),
    ]),
  )

  if (await storeJson.read((s) => s.shareRpc).const(effects)) {
    const rpcOrigin = await sdk.MultiHost.of(effects, rpcHostId).bindPort(
      rpcPort,
      { protocol: 'http' },
    )
    receipts.push(
      await rpcOrigin.export([
        sdk.createInterface(effects, {
          name: i18n('RPC'),
          id: rpcInterfaceId,
          description: i18n(
            "The node's RPC, for other packages on this server. Every request needs the node's access token.",
          ),
          type: 'api',
          masked: false,
          schemeOverride: null,
          username: null,
          path: '',
          query: {},
        }),
      ]),
    )
  }

  return receipts
})
