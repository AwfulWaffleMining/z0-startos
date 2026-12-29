import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

/* The action id 'config' and the field `shareRpc` are a PUBLISHED API: the
 * mining package raises a task against this action with the field prefilled. */
export const inputSpec = InputSpec.of({
  shareRpc: Value.toggle({
    name: i18n('Share RPC with other packages'),
    description: i18n(
      "Let other packages on this server use this node. Every request still needs the node's access token. Leave this off unless something needs it.",
    ),
    default: false,
  }),
})

export const config = sdk.Action.withInput(
  'config',
  async () => ({
    name: i18n('Settings'),
    description: i18n('Choose whether other packages can use this node'),
    warning: i18n('Saving restarts the node if it is running.'),
    // Must stay 'any': a dependent's task asks for this whether or not the
    // node is running.
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),
  inputSpec,
  async () => ({
    shareRpc: (await storeJson.read((s) => s.shareRpc).once()) ?? false,
  }),
  async ({ effects, input }) => {
    await storeJson.merge(effects, { shareRpc: input.shareRpc })
  },
)
