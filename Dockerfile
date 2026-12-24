ARG NODE_VERSION=20.18.1
FROM node:${NODE_VERSION}-alpine AS build

WORKDIR /usr/src/app

# The build outgrew Node 20's default heap once the MP3 encoder joined it.
ENV NODE_OPTIONS=--max-old-space-size=4096

COPY . .

# Vite inlines these at build time, so they have to exist before `pnpm build`, not at run time
ARG VITE_SENTRY_DSN
ARG VITE_SENTRY_RELEASE

# Org, project and token are build secrets, so none lands in an image layer. The plugin deletes the maps
# after uploading them; the find covers builds that had no token, so no image ships a map.
RUN --mount=type=secret,id=sentry_auth_token \
    --mount=type=secret,id=sentry_org \
    --mount=type=secret,id=sentry_project \
    npm install -g pnpm@10 && pnpm install \
    && SENTRY_AUTH_TOKEN="$(cat /run/secrets/sentry_auth_token 2>/dev/null)" \
       SENTRY_ORG="$(cat /run/secrets/sentry_org 2>/dev/null)" \
       SENTRY_PROJECT="$(cat /run/secrets/sentry_project 2>/dev/null)" \
       pnpm build \
    && find dist -name '*.map' -delete

FROM caddy:2-alpine
COPY --from=build /usr/src/app/dist /srv
COPY Caddyfile /etc/caddy/Caddyfile
EXPOSE 3000
