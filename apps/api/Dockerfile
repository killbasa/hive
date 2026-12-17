## Base ##
FROM node:26.15.0-alpine3.25 AS base

# python: sqlite compilation and supervisord
# ffmpeg: video post-processing
# nginx: serve static files and reverse proxy
# supervisor: run multiple processes in a container
RUN apk update --no-cache && \
	apk add --no-cache \
		python3=3.14.11-r0 \
		ffmpeg=9.1-r0 \
		nginx=1.30.9-r0 \
		supervisor=4.3.0-r1

## Dependencies ##
FROM alpine:3.25.1@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e AS dependencies

RUN wget -q https://github.com/yt-dlp/yt-dlp/releases/download/2026.08.19/yt-dlp \
		-O /tmp/yt-dlp && \
	chmod +x /tmp/yt-dlp

## Builder ##
FROM base AS builder

WORKDIR /temp

# If there's no sqlite pre-built binary, we need to build it
RUN apk add --no-cache \
	build-base=0.5-r4

# Node 25+ images ship without yarn or corepack, so run the release pinned in .yarnrc.yml
COPY .yarnrc.yml ./
COPY .yarn/releases ./.yarn/releases/
RUN ln -s "/temp/$(sed -n 's/^yarnPath: //p' .yarnrc.yml)" /usr/local/bin/yarn

COPY package.json yarn.lock tsconfig.json ./
COPY apps/api ./apps/api/
COPY apps/web ./apps/web/
# The CLI isn't built here, but its manifest keeps the lockfile's workspace list intact
COPY apps/cli/package.json ./apps/cli/
COPY packages ./packages/

RUN --mount=type=cache,id=yarn,target=/temp/.yarn/cache \
	yarn install --immutable && \
	yarn workspace @hive/web run build && \
	yarn workspace @hive/api run build:prod

# Reinstall with production dependencies only, each app getting its own node_modules
RUN --mount=type=cache,id=yarn,target=/temp/.yarn/cache \
	rm -rf node_modules apps/*/node_modules packages/*/node_modules && \
	YARN_NM_HOISTING_LIMITS=workspaces yarn workspaces focus --production @hive/api @hive/web && \
	mkdir -p output/api output/ui && \
	cp -a apps/api/package.json apps/api/db apps/api/static apps/api/dist apps/api/node_modules output/api/ && \
	cp -a apps/web/package.json apps/web/dist apps/web/node_modules output/ui/

## App ##
FROM base AS app

LABEL org.opencontainers.image.authors="killbasa <git@killbasa.com>"
LABEL org.opencontainers.image.source=https://github.com/killbasa/hive
LABEL org.opencontainers.image.licenses=AGPL-3.0-or-later

ENV NODE_ENV=production
ENV IS_CONTAINER=true
ENV PATH=/hive/bin:$PATH

RUN adduser --system --uid 1001 hive && \
	addgroup --system --gid 1001 hive && \
	mkdir -p /var/lib/hive/media && mkdir -p /var/lib/hive/downloads && chown -R hive:hive /var/lib/hive && \
	mkdir -p /hive/bin && chown -R hive:hive /hive/bin

# setup nginx - https://hg.nginx.org/nginx/
RUN chown -R hive:hive /var/lib/nginx && \
	chown -R hive:hive /var/log/nginx && \
	touch /run/nginx/nginx.pid && chown -R hive:hive /run/nginx/nginx.pid

# setup supervisord - https://github.com/Supervisor/supervisor
RUN mkdir -p /var/log/supervisor && chown -R hive:hive /var/log/supervisor && \
	mkdir -p /var/run/supervisor && chown -R hive:hive /var/run/supervisor && \
	touch /hive/supervisord.pid && chown -R hive:hive /hive/supervisord.pid

WORKDIR /hive

COPY --from=dependencies --chown=hive:hive /tmp/yt-dlp bin/
COPY --from=builder --chown=hive:hive /temp/apps/api/configs/supervisord.conf /etc/supervisord.conf
COPY --from=builder --chown=hive:hive /temp/apps/api/configs/nginx.conf /etc/nginx/nginx.conf
COPY --from=builder --chown=hive:hive /temp/output/ ./

USER hive:hive

VOLUME /var/lib/hive

EXPOSE 3001

CMD ["/usr/bin/supervisord"]
