# digisquares.com: one image with the pages, the web server, and the small service behind the contact form.
# Both bases are pinned to one build, so that the same source makes the same image.

# 1. The pages
FROM node:24.23.0-alpine3.24@sha256:da569d43a16b0fb87cfd57abdbf55e8bf7175a19683ebca4328bbddb68061a4c AS pages
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY astro.config.mjs tsconfig.json ./
COPY public ./public
COPY src ./src
RUN npm run build

# 2. The service behind the contact form. Its tests run here: a service that loses an enquiry never becomes an image.
FROM node:24.23.0-alpine3.24@sha256:da569d43a16b0fb87cfd57abdbf55e8bf7175a19683ebca4328bbddb68061a4c AS form
WORKDIR /srv/form
COPY form/package.json form/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY form/ ./
RUN npm test && rm form.test.mjs

# 3. What runs
FROM nginx:1.31.10-alpine3.24@sha256:7fc0fb4af7bf006aeb31aea88069976060f8f0a0a86b667126742cc17f4e31ae
ARG BUILD_SHA=unknown
LABEL org.opencontainers.image.revision="${BUILD_SHA}"
# The fixes that came out after the base was built, and Node for the form's service.
RUN apk upgrade --no-cache && apk add --no-cache nodejs
COPY nginx/site.conf /etc/nginx/conf.d/default.conf
COPY nginx/headers.conf nginx/old-addresses.map /etc/nginx/site/
COPY nginx/start-form.sh /docker-entrypoint.d/50-form.sh
COPY --from=form /srv/form /srv/form
COPY --from=pages /app/dist /usr/share/nginx/html
# A mistake in the web server's set-up stops the build, not the site.
RUN chmod 0755 /docker-entrypoint.d/50-form.sh && nginx -t && node --check /srv/form/start.mjs
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=4s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ && wget -q -O /dev/null http://127.0.0.1:3000/health || exit 1
