# z0

This is a node only. It has no wallet and holds no funds; to hold or stake Z0
you need the separate z0 wallet.

## Documentation

- [z0 documentation](https://github.com/z0-Network/z0/tree/main/docs) — how the
  network, mining and payments work.
- [z0 releases](https://github.com/z0-Network/z0/releases) — release notes,
  including upcoming network upgrades.

## Getting set up

1. Start the service. It begins downloading and verifying the z0 chain from the
   first block.
2. Watch **Chain Sync**. Finding peers can take a few minutes, because many z0
   nodes are full. The block total it shows is an estimate. It turns green when
   the newest block is recent.

## Using z0

### Peer interface

Other z0 nodes connect to yours here. Syncing works without it, but making it
reachable helps the network.

### Settings

**Share RPC with other packages** lets other services on this server, such as a
mining package, use this node. It is off by default. A service you share it
with gets full control of the node, including stopping it. Saving restarts the
node; it does not sync again.

### Keep it updated

z0 changes its rules from time to time, and a node that has not been updated
stops following the network. If **Chain Sync** says the node is stuck, update
this package.

If it reports two conflicting final checkpoints, do not uninstall the service.
Check the z0 releases page for instructions first.

### Backups

A backup keeps your settings, not the chain. After a restore the node downloads
the chain again.
