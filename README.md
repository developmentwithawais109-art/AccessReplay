# AccessReplay — Team Do Matter
Laravel Blade dashboard with a Node/Playwright/axe-core scanner, rule-based remediation, database-backed session history and recorded demo fallback.
## Setup
PHP 8.2+, Composer, Node 20+, MySQL (or SQLite for local smoke testing).
```sh
composer install
cp .env.example .env
php artisan key:generate
npm install
npx playwright install chromium
npm run build
```
Set DB_CONNECTION=mysql, DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME and DB_PASSWORD in .env, create the database, then run php artisan migrate and php artisan serve. Open localhost:8000. Run npm test for fixture regression tests.
## Safety
Live external scans are OFF by default. Local fixtures need no network. Do not enable external scanning in production unless Chromium runs in an isolated environment with an enforcing outbound proxy that resolves and blocks private, loopback, link-local, reserved and metadata IP ranges on every connection, disallows DNS rebinding and direct egress, and limits traffic. Set SCAN_EXTERNAL=true and SCAN_PROXY only after this infrastructure exists. Authorization checkbox is not proof of ownership; use authorized targets only. The scanner bounds pages and focus steps, blocks cross-origin resources and non-GET/HEAD requests, does not submit forms, and may miss issues if third-party resources are blocked. Do not expose publicly before auth, isolation, storage limits and abuse controls are reviewed.
## Scope
Actual axe rules and keyboard focus evidence; semantic supplemental checks; grouped likely common fixes; rule-based guidance (no generative AI claim); history, comparison, vision preview and browser print-to-PDF. Automated findings do not establish WCAG compliance. Local fixture DOM patch verification and predefined keyboard journey are implemented. Arbitrary external-page patching/journeys and production hosting remain outside verified scope. CI is configured, not a claim that tests already passed.
