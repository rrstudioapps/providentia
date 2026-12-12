# Providentia — SaaS Analytics Dashboard (Angular)

[![MIT license](https://img.shields.io/badge/license-MIT-4f46e5?style=for-the-badge)](LICENSE)
[![Live demo](https://img.shields.io/badge/Live-demo-0f172a?style=for-the-badge)](https://rrstudio.app/providentia/overview)
[![Getting started](https://img.shields.io/badge/Getting-started-0f766e?style=for-the-badge)](https://rrstudio.app/docs/providentia/getting-started/)
[![Support on Ko-fi](https://img.shields.io/badge/Ko--fi-Support-FF5E5B?style=for-the-badge&logo=ko-fi&logoColor=white)](https://ko-fi.com/rrstudioapps)


A free, production-ready admin dashboard template for SaaS products by **rrstudio**: revenue KPIs,
churn, active users, cohort retention, a customer table, a report builder, billing and account
settings — with light/dark mode and a fully responsive layout.

**[Live demo →](https://rrstudio.app/providentia/overview)** · sign in with
`demo@providentia.app` / `providentia-demo`

![Providentia demo](docs/demo.gif)

Built with the latest stable Angular and modern APIs only: **standalone components, signals,
`rxResource`, `linkedSignal`, Signal Forms, zoneless change detection, new control flow**.

| | |
|---|---|
| Framework | Angular 22 (standalone, zoneless, OnPush everywhere) |
| State | Signals, `computed`, `linkedSignal`, `rxResource` |
| Forms | Angular Signal Forms (`@angular/forms/signals`) |
| Styling | Tailwind CSS 4 with semantic design tokens |
| Charts | Apache ECharts 6 via `ngx-echarts` (tree-shaken, lazy-loaded) |
| Data | Swappable API layer: realistic mock data **or** HttpClient, one switch |

---

## Contents

> **New here?** Start with the step-by-step guide in [`docs/getting-started.md`](docs/getting-started.md):
> run it, rebrand it, add a page, connect your backend, apply roles and deploy.

- [Screenshots](#screenshots)
- [Features](#features)
- [Requirements](#requirements)
- [Installation](#installation)
- [Commands](#commands)
- [Project structure](#project-structure)
- [Connecting your real API](#connecting-your-real-api)
- [Customization](#customization)
- [Adding a new page](#adding-a-new-page)
- [Build & deploy](#build--deploy)
- [Browser support](#browser-support)
- [License](#license)
- [Support](#support)

---

## Screenshots

| Overview (light) | Overview (dark) |
|---|---|
| ![Overview, light mode](docs/screenshots/overview-light.png) | ![Overview, dark mode](docs/screenshots/overview-dark.png) |

| Users | Reports |
|---|---|
| ![Users table](docs/screenshots/users.png) | ![Report builder](docs/screenshots/reports.png) |

| Billing | Mobile |
|---|---|
| ![Billing](docs/screenshots/billing.png) | ![Mobile layout](docs/screenshots/mobile.png) |

| Team & roles | |
|---|---|
| ![Team settings with roles and invitations](docs/screenshots/team.png) | ![API keys and webhook endpoints](docs/screenshots/developers.png) |

---

## Features

- **Overview** — KPI cards (MRR, monthly active users, churn rate, ARPU) with deltas and sparklines;
  MRR growth, revenue by plan, daily/weekly active users, MRR movements (new / expansion /
  contraction / churn) and a cohort retention heatmap. Date range filter (3M/6M/12M/24M) and CSV export.
- **Users** — status tabs with live counts, debounced search, plan & country filters, sortable
  columns, pagination with page size (all kept in the URL, so views can be bookmarked and shared),
  multi-select with bulk CSV export and bulk delete, invite / edit / delete dialogs, customer detail
  drawer with "view as customer" (impersonation banner). On phones the table becomes a card list.
- **Reports** — report builder (metric, breakdown, time grouping, range, chart type) with summary
  cards, chart and table; saved reports (create, rename, delete) and CSV export.
- **Billing** — current plan, usage meters with thresholds, payment method form with card
  validation, monthly/yearly plan comparison, plan change & cancel/resume flows with confirmation
  dialogs, invoice history with downloads.
- **Team & roles** — Settings → Team lists the workspace members with their role, 2FA status and
  last activity, and pending invitations (resend, revoke, expired badge). Invite by email with a
  role, change roles, remove members; seats follow the plan and match the Billing meter. Four roles
  (Owner, Admin, Member, Viewer) drive menus, routes and buttons across the app, with a "no access"
  page and, in the demo, a **Preview as role** switch. See [Roles & permissions](#roles--permissions).
- **API keys & webhooks** — Settings → API & webhooks: create read-only or read & write API keys
  (secret shown once with a Copy button, optional expiry, expired badge, revoke with confirmation) and
  webhook endpoints (add, edit, enable/disable, delete, send a test event, delivery history with
  Redeliver on failures). Everyone can see them; only Owners and Admins (`developers.manage`) can change
  anything. On phones the keys table becomes a card list. See [API keys & webhooks](#api-keys--webhooks).
- **Settings** — Profile (with photo upload, cropped client-side), Notifications, Appearance,
  Security, Team and API & webhooks tabs as deep-linkable child routes (`/settings/security`), with dirty tracking, discard,
  validation and server-side field errors. Appearance includes a **theme configurator**: light / dark /
  system, six accent colors (all WCAG AA in both themes) and comfortable / compact density.
- **Auth** — login, registration with password strength meter, forgot/reset password, post-signup
  onboarding wizard, return-URL redirect after login.
- **Global** — command palette search (Ctrl/⌘ K) across pages, actions and customers, built on
  [ngx-command-palette](https://github.com/rrstudioapps/ngx-command-palette) (fuzzy search, recent items); notification
  feed with read state and deep links; in-app 404 and 403 ("no access") pages.

**Under the hood**

- Every route is **lazy loaded**; mock data and ECharts never land in the initial bundle.
- **Auth** guard + guest guard, bearer-token HTTP interceptor, persisted session.
- **Dark mode** (light / dark / system) without flash on load; charts re-theme automatically.
- **Responsive**: collapsible icon sidebar on desktop, off-canvas drawer on mobile.
- **Accessible**: semantic landmarks, `aria-*` on tabs/menus/dialogs, keyboard (Esc closes
  overlays), visible focus, status shown with icon + label (never color alone), color-blind
  validated chart palette.
- Global toast notifications, loading skeletons, error states with retry.
- **Tested**: unit tests with Vitest (`npm test`) and end-to-end tests with Playwright (`npm run e2e`).
- Zero UI-library lock-in: small, readable components you own.

---

## Requirements

| Tool | Version |
|---|---|
| Node.js | 22.22+, 24.15+ or 26+ (as required by Angular 22) |
| npm | 8 or newer (the project pins npm 11 in `packageManager`) |
| Angular | 22.2 (installed locally by `npm install`; a global Angular CLI is not needed) |

---

## Installation

```bash
npm install
npm start          # http://localhost:4200
```

Sign in with the demo account (also shown on the login page):

```
Email:    demo@providentia.app
Password: providentia-demo
```

You can also register a new account — in mock mode it is stored in your browser's localStorage.

> **Tip:** to reset the demo (session, registered accounts, plan changes, settings), clear the
> site's localStorage, or run `Object.keys(localStorage).filter(k => k.startsWith('providentia.')).forEach(k => localStorage.removeItem(k))`
> in the browser console.

---

## Commands

| Command | What it does |
|---|---|
| `npm start` | Dev server with hot reload on http://localhost:4200 |
| `npm run build` | Production build to `dist/providentia/browser/` |
| `npm run watch` | Development build in watch mode |
| `npm test` | Unit tests (Vitest) |
| `npm run e2e` | End-to-end tests (Playwright; run `npx playwright install` once first) |
| `npm run format` | Format sources with Prettier |

---

## Project structure

Code is organized **by feature**. Each feature owns its pages, components and data access.

```
src/
├─ index.html                  # No-flash theme script
├─ styles.css                  # Design tokens + Tailwind primitives (.card, .btn-*, .input, .table …)
└─ app/
   ├─ app.config.ts            # Providers: router, HttpClient, provideApi(), provideCharts()
   ├─ app.routes.ts            # Top-level lazy routes + guards
   ├─ config/links.ts          # Brand name and external links (support, download, demo)
   ├─ core/                    # App-wide singletons, no UI
   │  ├─ api/                  # provideApi(), apiProvider(), API_BASE_URL, error helpers
   │  ├─ auth/                 # AuthService, AuthApi (+ mock/http), guards, interceptor
   │  ├─ mock/                 # Seeded random generator, simulated latency
   │  ├─ models/               # Shared types (plans, pagination)
   │  ├─ notifications/        # Notification feed API (+ mock/http)
   │  ├─ storage/              # Safe localStorage wrapper
   │  └─ theme/                # ThemeService (light/dark/system)
   ├─ layout/                  # Shell (sidebar + topbar), auth layout, navigation, command palette
   ├─ shared/
   │  ├─ charts/               # <app-chart>, ECharts setup, theme & palette
   │  ├─ ui/                   # Icon, KPI card, pagination, dialog, toast, badges, segmented …
   │  └─ utils/                # Formatting (Intl), CSV export
   └─ features/
      ├─ auth/                 # login, register, forgot-password, reset-password
      ├─ onboarding/           # Post-signup wizard
      ├─ overview/
      │  ├─ overview.routes.ts # Lazy entry: binds OverviewApi → mock or http
      │  ├─ overview.page.ts
      │  ├─ components/        # One component per chart
      │  └─ data-access/
      │     ├─ overview.api.ts        # Abstract contract (what the UI depends on)
      │     ├─ overview.api.mock.ts   # In-browser implementation
      │     ├─ overview.api.http.ts   # HttpClient implementation
      │     ├─ overview.mock-data.ts  # Realistic data generator
      │     └─ overview.models.ts     # Types = the API's JSON shape
      ├─ users/                # same layout
      ├─ reports/              # same layout
      ├─ billing/              # same layout
      ├─ settings/             # same layout + child routes per tab
      └─ not-found/            # In-app 404 page
e2e/                           # Playwright tests
public/                        # Favicons
```

**Conventions**

- Components are standalone, `OnPush`, use `input()` / `output()` / `model()` and the built-in
  control flow (`@if`, `@for`).
- Pages load data with `rxResource` and keep the previous value while reloading via
  `linkedSignal`, so filters never flash an empty state.
- Feature code never imports another feature. Shared things live in `core/` or `shared/`.

---

## Connecting your real API

The UI depends only on **abstract API classes** (`OverviewApi`, `UsersApi`, `BillingApi`,
`SettingsApi`, `TeamApi`, `AuthApi`). Each has a mock and an HTTP implementation. Switching is one line in
`src/app/app.config.ts`:

```ts
// Mock data (default)
provideApi({ mode: 'mock' }),

// Real backend
provideApi({ mode: 'http', baseUrl: 'https://api.your-saas.com' }),
```

Nothing else changes — no component knows where data comes from. The auth interceptor attaches
`Authorization: Bearer <token>` to every request sent to `baseUrl`.

### Endpoints expected by the HTTP implementations

The full contract is in **[`docs/openapi.yaml`](docs/openapi.yaml)** (OpenAPI 3.1): paths, parameters,
JSON schemas and error codes. Open it in Swagger Editor or Redoc, generate server stubs or a client
for your language, or run a mock server from it (for example `npx @stoplight/prism-cli mock docs/openapi.yaml`).
It is also published as the [API reference](https://rrstudio.app/docs/providentia/).

The JSON shapes are the TypeScript interfaces in each feature's `*.models.ts`.

| Feature | Method & path | Response |
|---|---|---|
| Auth | `POST /auth/login` `{ email, password, remember }` | `AuthSession` |
| | `POST /auth/register` `{ name, company, email, password }` | `AuthSession` |
| | `POST /auth/logout` | — |
| | `POST /auth/password/forgot` `{ email }` | — |
| | `POST /auth/password/reset` `{ token, password }` | — |
| Notifications | `GET /notifications` | `AppNotification[]` |
| | `POST /notifications/read` `{ ids }` | — |
| Onboarding | `POST /onboarding` `OnboardingData` | — |
| Overview | `GET /analytics/overview?range=3m\|6m\|12m\|24m` | `OverviewData` |
| Users | `GET /users?search=&plan=&status=&country=&sort=&direction=&page=&pageSize=` | `UserPage` |
| | `GET /users/export?…same filters…` | `AppUser[]` |
| | `POST /users/invitations` `{ name, email, company, plan, country }` | `AppUser` |
| | `PATCH /users/:id` `UpdateUserRequest` | `AppUser` |
| | `POST /users/delete` `{ ids }` | — |
| Reports | `POST /reports/run` `ReportDefinition` | `ReportResult` |
| | `GET /reports` | `SavedReport[]` |
| | `POST /reports` / `PUT /reports/:id` `{ name, definition }` | `SavedReport` |
| | `DELETE /reports/:id` | — |
| Billing | `GET /billing` | `BillingOverview` |
| | `PUT /billing/subscription` `{ plan, cycle }` | `Subscription` |
| | `PATCH /billing/subscription` `{ cancelAtPeriodEnd }` | `Subscription` |
| | `PUT /billing/payment-method` `PaymentMethodUpdate` ¹ | `PaymentMethod` |
| | `GET /billing/invoices/:id/pdf` | PDF blob |
| Team | `GET /team` | `Team` |
| | `POST /team/invites` `{ email, role }` | `Team` |
| | `POST /team/invites/:id/resend` | `Team` |
| | `DELETE /team/invites/:id` | `Team` |
| | `PATCH /team/members/:id` `{ role }` | `Team` |
| | `DELETE /team/members/:id` | `Team` |
| Developers | `GET /developers` | `Developers` |
| | `POST /developers/keys` `{ name, access, expiresInDays }` | `{ developers, secret }` (secret only here) |
| | `DELETE /developers/keys/:id` | `Developers` |
| | `POST /developers/webhooks` `{ url, description, events }` | `Developers` |
| | `PATCH /developers/webhooks/:id` `{ url?, description?, events?, enabled? }` | `Developers` |
| | `DELETE /developers/webhooks/:id` | `Developers` |
| | `POST /developers/webhooks/:id/test` | `WebhookDelivery` |
| | `GET /developers/webhooks/:id/deliveries` | `WebhookDelivery[]` (newest first, max 20) |
| | `POST /developers/webhooks/:id/deliveries/:deliveryId/redeliver` | `WebhookDelivery` |
| Settings | `GET` / `PUT /me/profile` | `Profile` |
| | `POST /me/avatar` (multipart, field `avatar`, 256×256 JPEG) | `{ avatarUrl }` |
| | `DELETE /me/avatar` | — |
| | `GET` / `PUT /me/notifications` | `NotificationPrefs` |
| | `GET /me/security` | `SecuritySettings` |
| | `POST /me/password` `{ current, next }` | — |
| | `PUT /me/security/2fa` `{ enabled }` | `SecuritySettings` |
| | `DELETE /me/sessions/:id` | `SecuritySettings` |

¹ The demo form sends the card number to keep the mock self-contained. In production, collect the
card with your payment provider's hosted fields (Stripe Elements, Paddle Checkout…) so card data
never touches your server, and send the token it returns instead.

Error responses: return JSON `{ "message": "…" }` with a 4xx/5xx status; the message is shown
to the user (see `core/api/api-error.ts`). Answer `403` when the user's role does not allow the
operation (see [Roles & permissions](#roles--permissions)); the OpenAPI file lists the permission
each operation needs (`x-permission`).

### Roles & permissions

Every workspace member has one of four roles. The single source of truth is
`src/app/core/auth/permissions.ts`:

| Permission | Owner | Admin | Member | Viewer |
|---|:-:|:-:|:-:|:-:|
| See Overview, customers, reports, team | ✓ | ✓ | ✓ | ✓ |
| `users.write` — invite and edit customers | ✓ | ✓ | ✓ | |
| `reports.write` — save, rename, delete reports | ✓ | ✓ | ✓ | |
| `users.delete` — delete customers | ✓ | ✓ | | |
| `users.impersonate` — "View as customer" | ✓ | ✓ | | |
| `billing.view` — open Billing | ✓ | ✓ | | |
| `team.manage` — invite, change roles, remove members | ✓ | ✓ | | |
| `developers.manage` — API keys and webhook endpoints | ✓ | ✓ | | |
| `billing.manage` — change plan, cancel, payment method | ✓ | | | |

- In templates: `access.can('users.delete')` (`AccessService`). Menus use the `permission` of each
  entry in `layout/navigation.ts`; routes use `permissionGuard('billing.view')`, which shows a
  "no access" page in place of the denied page.
- The role comes from `AuthSession.user.role`. There is exactly one owner, who cannot be removed
  or demoted, and nobody can change their own role.
- **The UI only hides what a role cannot do: your backend must enforce the same rules.** The mock
  APIs do (they answer `403`), so you can see how the UI reacts.
- With the mock API, the user menu has **Preview as role**: the whole app switches to what an
  Admin, Member or Viewer would see, with a banner to switch back. It is not available in `http` mode.

### API keys & webhooks

Settings → API & webhooks (`features/developers/`, UI in `features/settings/developers/`). Keys and
endpoints are read by everyone and changed only with `developers.manage`. Rules the mock applies
(and your backend should too): key names are unique and up to 40 characters, up to 10 keys and 5
endpoints, webhook URLs must be `https://` and unique, at least one event per endpoint, a test event
needs an enabled endpoint. The **secret of a key (`pk_live_` + 32 characters) is returned only by the
creation call**: store just a hash and the first 12 characters (the prefix the UI shows). Real
deliveries (signing, retries) are your backend's job: the mock only records the history. Data lives in
localStorage (`mock.developers`).

### Different backend shape?

Adapt inside the `*.api.http.ts` file — map your response to the model with `map(...)` from RxJS.
That file is the only place that knows about your backend. You can also mix modes, e.g. keep the
mock for one feature while the backend is not ready, by binding it explicitly in that feature's
routes file:

```ts
providers: [{ provide: BillingApi, useClass: MockBillingApi }]
```

### Tuning the mocks

- `core/mock/mock-response.ts` → `MOCK_LATENCY` controls simulated network delay (set to 0 for instant).
- `*.mock-data.ts` files generate data with a **fixed seed**, so the demo looks identical on every
  reload (great for screenshots). Change the seed or the generators to reshape the story.
- Revenue, customers and churn all come from one per-plan history in `core/mock/revenue-history.ts`,
  so Overview, Users and Reports always agree.
- The team (members, invitations, seats per plan) comes from `core/mock/team-roster.ts`, shared by
  Settings → Team and the "Team seats" meter in Billing.
- **Settings → Appearance → Mock API** (mock mode only) can simulate a slow network or failing
  requests, to see skeletons, error states and Retry buttons without a backend. Sign-in keeps working.

---

## Customization

### Colors & theme

Users can switch theme, accent color and density in **Settings → Appearance** (`ThemeService`;
saved in localStorage and applied by `index.html` before Angular boots, so there is no flash). The
presets live in `src/styles.css` (`:root[data-accent='…']`); to add one, copy a block, pick colors that
pass WCAG AA (accent text on surfaces and on its soft background, ink on accent buttons) and add it
to `ACCENTS` in `core/theme/theme.service.ts` and to the swatches in the Appearance page.

All UI colors are **semantic tokens** defined once in `src/styles.css`:

```css
:root { --app-accent: #4f46e5; --app-surface: #ffffff; … }   /* light */
.dark { --app-accent: #8a83ff; --app-surface: #12151c; … }   /* dark  */
```

Tailwind utilities are generated from them (`bg-surface`, `text-muted`, `border-line`,
`bg-accent`, `text-good`, …), so changing a token rebrands every component in both modes.
To switch the indigo accent to your brand color, change the four `--app-accent*` tokens in both
blocks, and `--app-brand-panel` (the promo panel of the sign-in pages: keep it dark enough for white
text).

Chart colors live in `shared/charts/chart-palette.ts` (light and dark steps of an 8-color
categorical palette validated for color-vision deficiencies, plus a sequential ramp for heatmaps).

### Data

- To show your own data, connect your backend as described in
  [Connecting your real API](#connecting-your-real-api).
- To reshape the demo data, edit `core/mock/revenue-history.ts` (MRR, customers and churn per plan,
  shared by every page) and the generators in the `*.mock-data.ts` files. They use a **fixed seed**,
  so the demo looks identical on every reload.
- Plans and prices of the demo live in `features/billing/data-access/billing.api.mock.ts`; the demo
  account is in `core/auth/auth.api.mock.ts`.
- `core/mock/mock-response.ts` → `MOCK_LATENCY` controls the simulated network delay.
- **Public demo mode:** `ng build --configuration production,demo` signs visitors in with the demo
  account instead of showing the login page, so every screen can be opened from a link (handy for a
  live preview). Normal builds keep the login. See `src/app/config/demo.ts`.

### Brand name & logo

Search the project for `Providentia` (sidebar, auth layout, page titles in `app.routes.ts`,
`index.html`), plus the `providentia.` localStorage prefix in `core/storage/local-storage.ts`
and `index.html`. The logo mark is the `logo` icon in `shared/ui/icon.ts` — replace it with your
SVG, and swap `public/favicon.svg`, `favicon.ico` and `apple-touch-icon.png`.

### Support, guide, API reference and source code links

The sidebar can show "Getting started" and "API reference" links and a "☕ Support" button, the
topbar a "Get the code" button. They read their links from `src/app/config/links.ts` and are hidden
while the link is empty (`''`), which is how they ship. Set `GUIDE_URL`, `API_DOCS_URL`, `KOFI_URL` or
`DOWNLOAD_URL` to show them again
with your own links (for example, `API_DOCS_URL` pointing to your rendering of `docs/openapi.yaml`).

### Fonts

Inter is bundled with the app (`@fontsource-variable/inter`, listed in `angular.json` → `styles`):
no request goes to Google Fonts, so there is nothing to disclose under GDPR. To use another font,
replace that entry and `--font-sans` in `styles.css`.

### Locale & currency

`shared/utils/format.ts` exposes `LOCALE` and `CURRENCY`; all numbers, currencies and dates in
the app and in chart tooltips go through these formatters.

### Icons

`shared/ui/icon.ts` contains a small inline set of [Lucide](https://lucide.dev) icons. Add one by
copying its SVG inner markup into the `ICONS` map — the `IconName` type updates automatically.

### Charts

`<app-chart [options]="…">` wraps ngx-echarts and applies the active theme. To use more ECharts
types/components (e.g. `ScatterChart`, `DataZoomComponent`), register them in
`shared/charts/echarts-setup.ts` — only what's registered is bundled.

---

## Adding a new page

1. Create `src/app/features/projects/` with `projects.page.ts` (and a `data-access/` folder if it
   needs data: abstract `ProjectsApi` + mock + http, following the existing features).
2. Add `projects.routes.ts`:

   ```ts
   export default [
     {
       path: '',
       providers: [apiProvider(ProjectsApi, { mock: MockProjectsApi, http: HttpProjectsApi })],
       component: ProjectsPage,
     },
   ] satisfies Routes;
   ```

3. Register it under the shell in `app.routes.ts`:

   ```ts
   { path: 'projects', title: 'Projects · Providentia', loadChildren: () => import('./features/projects/projects.routes') },
   ```

4. Add it to the sidebar in `layout/navigation.ts`.

Use `<app-page-header>`, `.card`, `<app-kpi-card>`, `<app-chart>`, `<app-pagination>` and the
other `shared/ui` pieces to stay consistent.

---

## Build & deploy

```bash
npm run build
```

Output: `dist/providentia/browser/` — a static SPA you can host anywhere
(Netlify, Vercel, Cloudflare Pages, S3 + CloudFront, Nginx…).

Because routing uses the HTML5 History API, configure your host to **serve `index.html` for
unknown paths**. Examples:

- **Netlify** — `public/_redirects`: `/*  /index.html  200`
- **Vercel** — `vercel.json`: `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`
- **Nginx** — `try_files $uri $uri/ /index.html;`

If the app is served from a sub-path, build with `ng build --base-href /dashboard/`.

Before going to production, switch to `provideApi({ mode: 'http', … })`, remove the demo
credentials hint from `features/auth/login/login.page.ts` and the demo password hint from
`features/settings/security/security-settings.ts`, and remove the analytics `<script>` tag
from `src/index.html` if present.

---

## Browser support

Latest two versions of Chrome, Edge, Firefox and Safari (desktop and mobile), per Angular's
browser support policy.

---

## License

Providentia is free and open source under the [MIT license](LICENSE): use it, modify it and ship
it in personal, commercial and client projects. Keep the copyright notice in your copy.

Third-party components keep their own licenses: see
[THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md). All names, companies and figures in the demo
data are fictional.

---

## Support

[![Support me on Ko-fi](https://img.shields.io/badge/Ko--fi-Support%20rrstudio-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/rrstudioapps)

Providentia is free. If it saves you time, you can support its development on
[Ko-fi](https://ko-fi.com/rrstudioapps) ☕ — thank you!

Questions or bug reports: [info@rrstudio.app](mailto:info@rrstudio.app).

