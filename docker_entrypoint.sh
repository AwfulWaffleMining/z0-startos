#!/bin/sh
# Prepares z0d's data directory and starts z0d with the arguments given, which
# startos/main.ts builds. Every check that can fail a start runs before the
# first write.
set -eu

# Overridden only by the tests.
bundle=${Z0_BUNDLE:-/opt/z0/network}
data=${Z0_DATA:-/data/z0d}
public=${Z0_PUBLIC:-/public}
z0d=${Z0_BIN:-z0d}

die() {
    echo "z0: $*" >&2
    exit 1
}

# ── checks ────────────────────────────────────────────────────────────────
for d in payment-suites stake-suites epoch-roots; do
    [ -d "$bundle/$d" ] || die "this image has no $d"
done
(cd "$bundle" && sha256sum -c --status genesis.json.sha256) ||
    die "this image's genesis.json does not match its checksum"
if [ -f "$data/genesis.json" ]; then
    cmp -s "$bundle/genesis.json" "$data/genesis.json" ||
        die "the stored chain belongs to another network: its genesis.json differs from this release"
fi
[ -d "$public" ] || die "$public is not mounted"
token=$(od -An -N24 -tx1 /dev/urandom | tr -d ' \n')
[ "${#token}" -eq 48 ] || die "could not generate an RPC token"

# ── writes ────────────────────────────────────────────────────────────────
umask 077
mkdir -p "$data"
[ -f "$data/genesis.json" ] || {
    cp "$bundle/genesis.json" "$data/genesis.json.tmp"
    mv "$data/genesis.json.tmp" "$data/genesis.json"
}
# The proof keys follow the release: an update brings the ones it runs with.
for d in payment-suites stake-suites epoch-roots; do
    mkdir -p "$data/$d"
    cp -R "$bundle/$d/." "$data/$d/"
done

# A new RPC token on every start, for z0d and for the packages allowed to read
# the public volume. Written to a temporary file and renamed, so neither reader
# ever sees half a token.
for f in "$data/rpc-token" "$public/rpc-token"; do
    printf '%s' "$token" >"$f.tmp"
    mv "$f.tmp" "$f"
done

exec "$z0d" "$@"
