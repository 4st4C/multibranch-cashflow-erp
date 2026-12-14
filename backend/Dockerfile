FROM php:8.3-cli-alpine

RUN apk add --no-cache git unzip curl libzip-dev oniguruma-dev \
    && docker-php-ext-install pdo pdo_mysql mbstring zip

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

RUN composer create-project laravel/laravel . --prefer-dist --no-interaction \
    && rm -f .env \
    && php artisan config:clear

COPY overlay/ ./

EXPOSE 8000

CMD ["sh", "-c", "php artisan key:generate --force && php artisan migrate --force && php artisan db:seed --force && php artisan serve --host=0.0.0.0 --port=8000"]
