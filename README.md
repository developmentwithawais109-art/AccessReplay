# AccessReplay — Team Do Matter

Phase 1: Laravel Blade frontend, preserving the original interactive design and recorded fixture data. No live scanner or database integration yet.

## Run locally

Requirements: PHP 8.2+, Composer, optional Node.js/npm.

```sh
composer install
cp .env.example .env
php artisan key:generate
php artisan serve
```

Open http://localhost:8000. The existing design CSS works without npm. Optional Tailwind 4 build: `npm install && npm run build`. The original custom CSS is retained to preserve the design; Tailwind is configured for subsequent UI development. The frontend uses plain JavaScript and recorded demo data, not live scans.

## Structure

- `resources/views/layouts/app.blade.php`: layout
- `resources/views/partials/sidebar.blade.php`: navigation
- `resources/views/dashboard.blade.php`: dashboard view
- `public/css/accessreplay.css`: existing design styles
- `public/js/accessreplay.js`: UI and recorded fixture data
- `routes/web.php`: frontend route

The Laravel bootstrap is a minimal scaffold; dependencies and runtime must be tested locally. Phase 2 will add MySQL, Node.js/Playwright and axe-core scanner integration. No paid API required.
