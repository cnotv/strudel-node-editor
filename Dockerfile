ARG NODE_VERSION=20.18.1
FROM node:${NODE_VERSION}-alpine AS build

WORKDIR /usr/src/app

COPY . .

# Vite inlines these at build time, so they have to exist before `pnpm build`, not at run time
ARG VITE_SENTRY_DSN
ARG VITE_SENTRY_RELEASE
ARG SENTRY_ORG
ARG SENTRY_PROJECT

# The token is a build secret, so it never lands in an image layer. The plugin deletes the maps
# after uploading them; the find covers builds that had no token, so no image ships a map.
RUN --mount=type=secret,id=sentry_auth_token \
    npm install -g pnpm@9 && pnpm install \
    && SENTRY_AUTH_TOKEN="$(cat /run/secrets/sentry_auth_token 2>/dev/null)" pnpm build \
    && find dist -name '*.map' -delete

FROM caddy:2-alpine
COPY --from=build /usr/src/app/dist /srv
COPY Caddyfile /etc/caddy/Caddyfile
EXPOSE 3000
