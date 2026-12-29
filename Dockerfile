# z0d for StartOS, from the pinned upstream Linux release archive.
# Version, commit and checksum come from startos/utils.ts through the manifest.
FROM debian:trixie-slim AS fetch
ARG Z0_VERSION
ARG Z0_COMMIT
ARG Z0_SHA256
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /dl
# No curl --retry: on retry it restarts into the same partial file and corrupts
# it. One attempt, then the checksum decides.
RUN set -eu; \
    short=$(printf '%.7s' "${Z0_COMMIT}"); \
    curl -fsSL -o z0.tar.gz "https://github.com/z0-Network/z0/releases/download/v${Z0_VERSION}/z0-${Z0_VERSION}-g${short}-x86_64-linux-gnu.tar.gz"; \
    echo "${Z0_SHA256}  z0.tar.gz" | sha256sum -c -; \
    mkdir out; \
    tar -xzf z0.tar.gz -C out --strip-components=1 --no-same-owner; \
    cd out; \
    sha256sum -c --quiet SHA256SUMS; \
    grep -qx "project ${Z0_COMMIT}" BUILDINFO

# The binary needs glibc 2.35 or newer. curl is for the sync health check.
FROM debian:trixie-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl \
 && rm -rf /var/lib/apt/lists/*
COPY --from=fetch /dl/out/bin/z0d /usr/local/bin/z0d
COPY --from=fetch /dl/out/network/ /opt/z0/network/
COPY --from=fetch /dl/out/LICENSE /dl/out/THIRD_PARTY_NOTICES.md /dl/out/BUILDINFO /opt/z0/
COPY docker_entrypoint.sh /usr/local/bin/docker_entrypoint.sh
RUN chmod 755 /usr/local/bin/z0d /usr/local/bin/docker_entrypoint.sh \
 && z0d version \
 && z0d capabilities | grep -q '"main_proof_checking":true'
