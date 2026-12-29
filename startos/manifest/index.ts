import { setupManifest } from '@start9labs/start-sdk'
import {
  imageId,
  mainVolumeId,
  publicVolumeId,
  z0Commit,
  z0Sha256,
  z0Version,
} from '../utils'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'z0',
  title: 'z0',
  license: 'MIT',
  packageRepo: 'https://github.com/AwfulWaffleMining/z0-startos',
  upstreamRepo: 'https://github.com/z0-Network/z0',
  marketingUrl: 'https://z0.network',
  donationUrl: null,
  description: { short, long },
  volumes: [mainVolumeId, publicVolumeId],
  images: {
    [imageId]: {
      source: {
        dockerBuild: {
          buildArgs: {
            Z0_VERSION: z0Version,
            Z0_COMMIT: z0Commit,
            Z0_SHA256: z0Sha256,
          },
        },
      },
      // Upstream publishes Linux binaries for x86_64 only.
      arch: ['x86_64'],
    },
  },
  // Upstream's stated minimum for a node. In bytes.
  hardwareRequirements: { ram: 2 * 1024 ** 3 },
})
