# Updating the upstream version

Upstream is `z0d` from <https://github.com/z0-Network/z0>. This package does not
build it: it installs the binary from the official x86_64 Linux release archive.

A release that carries a network upgrade has a deadline: nodes that are not
updated stop at the upgrade height.

## Determining the upstream version

The pin is `z0Version`, `z0Commit` and `z0Sha256` in `startos/utils.ts`.

```sh
gh release view -R z0-Network/z0 --json tagName,publishedAt,body
gh api repos/z0-Network/z0/commits/vX.Y.Z --jq .sha
```

## Applying the bump

1. Set `z0Version` (without the `v`) and `z0Commit` (all 40 characters). The
   archive's name uses the first 7 characters of the commit; the release notes
   may show another form. Check it against the asset list.
2. Download the archive, recompute its SHA256, and compare it with the release's
   `SHA256SUMS` and with GitHub's digest for the asset. Set `z0Sha256`.
3. In the archive, compare `examples/main.env` with `seeds` in
   `startos/utils.ts`, and `network/genesis.json` with the previous release's.
   Genesis must not change: the entrypoint refuses to start if it does.
4. Check that `network/` still holds exactly the directories the entrypoint
   copies, and that `z0d`'s usage still takes the arguments in `startos/main.ts`.
5. Check that `getstallreport` still returns `height`, `tip_time`, `now`,
   `peers` and `finality_conflict`.
