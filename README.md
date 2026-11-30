# AccessReplay — Team Do Matter
Laravel Blade dashboard with a Node/Playwright/axe-core scanner, rule-based remediation, database-backed session history and live measured scan results.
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
External scanning is OFF by default. A per-scan local HTTP/CONNECT proxy pins DNS-resolved public IPv4 destinations and permits only the selected origin. Private IPs, cross-origin resources, WebSockets and non-read requests are blocked by policy. For authorized trusted local/isolated testing, set SCAN_EXTERNAL=true and SCAN_ALLOWED_HOSTS to exact approved hostnames, e.g. example.com. External browser JavaScript is disabled, resources are restricted to the selected origin, and the browser receives a minimized environment. This is a restricted static-rendering audit, not a complete dynamic-site audit. Run node scanner/external-test.mjs for a read-only public example-domain smoke test. Browser-level controls are not a complete network sandbox: public deployment requires OS/container egress enforcement, authentication and resource limits. Do not scan targets without authorization. Same-origin-only rendering may omit resources.
## Optional Groq AI
Set ACCESSREPLAY_AI=true, AI_PROVIDER=groq, GROQ_MODEL=openai/gpt-oss-20b and provide GROQ_API_KEY through a secret environment variable. Never commit the key. AI suggestions require review and retesting.
## Optional free local AI
Install Ollama from https://ollama.com/download, run `ollama pull llama3.2:1b`, ensure the local server listens on 127.0.0.1:11434, set ACCESSREPLAY_AI=true and OLLAMA_MODEL=llama3.2:1b in .env, then run php artisan config:clear. No API key is needed. If unavailable, the Fix Studio falls back to rules. See docs/TESTING.md.
## Scope
Actual axe rules and keyboard focus evidence; semantic supplemental checks; grouped likely common fixes; rule-based guidance and optional AI suggestions; history, comparison, vision preview and browser print-to-PDF. Automated findings do not establish WCAG compliance. Local fixture DOM patch verification and predefined keyboard journey are implemented. Arbitrary external-page patching/journeys and production hosting remain outside verified scope. CI is configured, not a claim that tests already passed.
