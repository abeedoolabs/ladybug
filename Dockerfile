# Generated ONCE by `radish create app`, then yours.
# Regeneration preserves this file — your edits are safe here.
# ── Builder ──
FROM node:20-slim AS builder

WORKDIR /app

# Build dependencies for native modules (bcrypt, sharp, etc.)
RUN apt-get update && apt-get install -y python3 make g++ git && rm -rf /var/lib/apt/lists/*

# Private registry for @radish packages
COPY .npmrc ./
COPY package*.json ./
RUN npm ci

COPY . .

# Recreate datalayer symlinks (Docker COPY doesn't preserve symlinks)
RUN if [ -d ".radish/lib/datalayer/routes/api/v1" ]; then \
      rm -rf src/routes/api/v1 2>/dev/null; \
      ln -s "$(pwd)/.radish/lib/datalayer/routes/api/v1" src/routes/api/v1; \
    fi

RUN npx svelte-kit sync && npm run build
RUN npm prune --production

# ── Production ──
FROM node:20-slim

WORKDIR /app

RUN useradd -r -u 1001 -g root sveltekit

COPY --from=builder --chown=sveltekit:root /app/build ./build
COPY --from=builder --chown=sveltekit:root /app/node_modules ./node_modules
COPY --from=builder --chown=sveltekit:root /app/package.json ./

# Files read from DISK at runtime. Everything else from the datalayer — models, repos,
# services, contracts — is bundled into build/ by vite and must not be copied.
#
# This previously copied src/lib/core, src/lib/services and src/lib/contracts, which do
# not exist: the datalayer lives under .radish/ and is reached through path aliases. So
# the first deploy of every generated app died on
# `lstat /app/src/lib/core: no such file or directory`, and the comment above them
# ("needed at runtime for models/repos") was wrong twice over.
#
# Only these three are genuinely read at runtime:
#   MANIFEST.json  — the Build Info panel (radishVersion, generatedAt)
#   .radish/docs and .radish/lib/datalayer/docs — the docs viewer reads markdown with
#                    fs.readFile from process.cwd()
#
# Copied individually rather than taking all of .radish, which is ~78MB in a typical app
# — 73MB of it node_modules belonging to the generated packages, already bundled. Omit
# MANIFEST.json and the Build Info panel degrades silently to "unknown"; omit the docs
# directories and /docs returns 500 in production while everything else looks fine.
COPY --from=builder --chown=sveltekit:root /app/.radish/MANIFEST.json ./.radish/MANIFEST.json
COPY --from=builder --chown=sveltekit:root /app/.radish/docs ./.radish/docs
COPY --from=builder --chown=sveltekit:root /app/.radish/lib/datalayer/docs ./.radish/lib/datalayer/docs

# var/media, NOT static/uploads. `static/` is a build-time directory: `node build` serves
# a snapshot taken at build time, so a file written there afterwards is not served by the
# static handler anyway — but it IS served by Vite in development, which would make every
# upload readable with no token on a developer's machine and gated in production. The only
# read path is /media/<id>.
RUN mkdir -p logs var/media && chown -R sveltekit:root logs var/media

USER sveltekit
EXPOSE 3000

ENV NODE_ENV=production
ENV PORT=3000

# Build provenance. Passed by .gitlab-ci.yml and read at runtime by
# src/lib/server/build-info.ts, which renders the admin Build Info panel.
#
# Declared in THIS stage rather than the builder, and that is the whole trick: build-info.ts
# reads process.env when a request is served, so the values have to survive into the final
# image. An ARG in the builder stage is gone by then, and the panel would show the same
# blanks it shows without any of this.
#
# Empty defaults, not "unknown" — the panel omits a row it has no value for, and a literal
# "unknown" is indistinguishable from a real one.
ARG BUILD_HASH=
ARG BUILD_DATE=
ARG BUILD_MSG=
ARG BUILD_TAG=
ARG BUILD_TIME=
ENV VITE_BUILD_HASH=$BUILD_HASH
ENV VITE_BUILD_DATE=$BUILD_DATE
ENV VITE_BUILD_MSG=$BUILD_MSG
ENV VITE_BUILD_TAG=$BUILD_TAG
ENV BUILD_TIME=$BUILD_TIME

# Ties the public image (ghcr.io/abeedoolabs/ladybug) to its GitHub repository, so the package
# shows on the repo page and inherits its visibility and description.
LABEL org.opencontainers.image.source="https://github.com/abeedoolabs/ladybug" \
      org.opencontainers.image.description="Ladybug: turns bug reports from apps, people and AI agents into issues in your own GitLab or GitHub." \
      org.opencontainers.image.licenses="MIT"

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=5 \
  CMD node -e "require('http').get('http://localhost:3000/api/v1/health', (r) => {process.exit(r.statusCode < 500 ? 0 : 1)})"

CMD ["node", "build/index.js"]
