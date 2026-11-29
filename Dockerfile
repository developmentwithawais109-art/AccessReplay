FROM node:22-bookworm-slim AS node
FROM php:8.3-cli-bookworm
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s /usr/local/lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm && apt-get update && apt-get install -y --no-install-recommends git unzip libsqlite3-dev libonig-dev libzip-dev && docker-php-ext-install pdo_sqlite mbstring zip && rm -rf /var/lib/apt/lists/*
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /app
COPY . .
ENV PLAYWRIGHT_BROWSERS_PATH=/opt/playwright
RUN mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache && composer install --no-dev --optimize-autoloader --no-interaction && npm install --no-audit --no-fund && npm run build && node node_modules/playwright/cli.js install --with-deps chromium && chmod -R a+rX /opt/playwright
RUN useradd -m -u 10001 appuser && chown -R appuser:appuser /app
RUN su -s /bin/sh appuser -c 'npm test'
EXPOSE 8080
CMD ["sh","-c","mkdir -p /data && touch /data/database.sqlite && chown -R appuser:appuser /data && if [ ! -s /data/app.key ]; then php artisan key:generate --show --no-interaction > /data/app.key; chmod 600 /data/app.key; chown appuser:appuser /data/app.key; fi && export APP_KEY=$(cat /data/app.key) && su -s /bin/sh appuser -c 'php artisan migrate --force && php artisan serve --host=0.0.0.0 --port=${PORT:-8080}'"]
