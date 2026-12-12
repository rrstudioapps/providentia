# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [1.6.0] — 2026-12-12

### Changed

- The global search (Ctrl/⌘ K) now uses [@rrstudioapps/ngx-command-palette](https://github.com/rrstudioapps/ngx-command-palette)
  instead of a custom component: fuzzy search with highlighted matches, a "Recent" section, full keyboard
  navigation, focus trap and restore, and the browser back button closes it. Same pages (filtered by role),
  settings, actions and customer search as before. Its colors follow the app tokens (`.rr-cp` block in `src/styles.css`).
- The topbar no longer handles Ctrl/⌘ K itself: `provideCommandPalette()` in `app.config.ts` does.

### Added

- End-to-end tests for the global search (`e2e/search.spec.ts`, desktop and mobile).

## [1.5.0] — 2026-12-12

### Changed

- **Providentia is now open source under the MIT license.** The full source code is on GitHub at
  https://github.com/rrstudioapps/providentia; it is no longer distributed through Polar.
- The topbar button of the live demo is now "Get the code" and links to the GitHub repository
  (`DOWNLOAD_URL` in `src/app/config/links.ts`, hidden while empty as before). New `github` icon.
- README, contributing guide and security policy updated for the open source repository.

## [1.4.3] — 2026-11-24

### Changed

- Contact address for questions and bug reports is now info@rrstudio.app (`SUPPORT_EMAIL` in `src/app/config/links.ts`, README). No other change.

## [1.4.2] — 2026-11-23

### Changed

- The live demo, the API reference and the Getting started guide moved to https://rrstudio.app. The links in the README and in `docs/getting-started.md` point to the new address (the old one redirects). No change to the template code.

## [1.4.1] — 2026-11-14

### Added

- Step-by-step guide `docs/getting-started.md`: run it, rebrand it, add a page (a complete Projects
  example, checked to build), connect your backend, apply roles and permissions, deploy. Also online at
  https://rrstudio.app/docs/providentia/getting-started/.
- Optional "Getting started" link in the sidebar (`GUIDE_URL` in `config/links.ts`, empty in the
  download like the other links).

### Changed

- README: production checklist also removes the demo password hint from Settings → Security.

Includes everything from 1.4.0 (API keys & webhooks, accessibility fixes, see the 1.4.0 entry in
`CHANGELOG.md`).

## [1.4.0] — 2026-11-14

### Added

- API keys & webhooks: Settings → API & webhooks. Create API keys (read only or read & write,
  optional expiry of 30 days, 90 days or 1 year); the full key is shown once with a copy button and
  only its prefix is kept. Revoke keys with a confirmation; expired keys are flagged.
- Webhook endpoints: add, edit, enable/disable and delete endpoints for customer, subscription,
  invoice and team events; send a test event; delivery log with status code and duration, and
  redelivery of failed deliveries.
- New permission `developers.manage` (Owner and Admin). Members and Viewers get a read-only view; the
  mock API answers `403` to their writes, `422`/`409` to invalid or duplicate keys and endpoints.
- `DevelopersApi` (mock and HTTP) and nine new endpoints in `docs/openapi.yaml`
  (`/developers`, `/developers/keys`, `/developers/webhooks`, test and deliveries).
- Command palette entry "API keys & webhooks", new `copy` icon, end-to-end tests on desktop and phone.

### Changed

- Dialogs scroll inside the screen when they are taller than it (long forms on short phones).

### Fixed

- Accessibility: the Export buttons of Overview and Reports have an accessible name on phones, where
  only the icon is visible.
- Accessibility: `aria-sort` of the Users table moved from the sort button to its column header,
  where screen readers expect it.

## [1.3.2] — 2026-11-14

### Fixed

- Charts on phones: after rotating to landscape and back, the charts kept the landscape width and
  pushed the page sideways. They now shrink back to the screen (`contain: inline-size` on the chart).
- End-to-end tests: the horizontal-scroll check now compares with the screen width, because on
  phones `innerWidth` grows with the content and hid the overflow. New test for the rotation case.

Includes everything from 1.3.0 (Team & roles, permissions, 403 page, role preview, see the 1.3.0
entry in `CHANGELOG.md`).

## [1.3.1] — 2026-11-13

### Fixed

- Forgot password: `POST /auth/password/forgot` answers `422` to a malformed email (documented in
  `docs/openapi.yaml` and returned by the mock API), and the page shows the server message. It still
  never reveals whether an account exists.
- `docs/openapi.yaml` now has a license URL and passes Redocly lint with no warnings.

Includes everything from 1.3.0 (Team & roles, permissions, 403 page, role preview, see the 1.3.0
entry in `CHANGELOG.md`).

## [1.3.0] — 2026-11-13

### Added

- Team & roles: Settings → Team with the workspace members (role, 2FA, last activity) and pending
  invitations (resend, revoke, expired badge). Invite by email with a role, change roles, remove
  members with a confirmation. Seats follow the plan and are shared with the Billing "Team seats"
  meter; downgrading to a plan with fewer seats than the team uses is refused.
- Four roles — Owner, Admin, Member, Viewer — with one permission table
  (`core/auth/permissions.ts`), `AccessService.can()` for templates and `permissionGuard()` for
  routes. Menus, the command palette and the buttons of Users, Reports and Billing follow the role.
- "No access" (403) page shown in place of a page the role may not open.
- Preview as role (mock API only): the user menu switches the whole app to what an Admin, Member
  or Viewer sees, with a banner to switch back.
- The mock APIs enforce the same permissions and answer `403`, like a real backend should.
- `TeamApi` (mock and HTTP) and six new endpoints in `docs/openapi.yaml`, which now lists the
  permission each operation requires (`x-permission`) and its `403` response.
- Optional "API reference" link in the sidebar (`API_DOCS_URL` in `src/app/config/links.ts`, empty
  by default).

### Changed

- `UserRole` adds `viewer`. `UsageMetric.limit` can be `null` (unlimited), shown as "Unlimited".
- New endpoints for your backend: `GET /team`, `POST /team/invites`,
  `POST /team/invites/:id/resend`, `DELETE /team/invites/:id`, `PATCH /team/members/:id`,
  `DELETE /team/members/:id`. Existing write endpoints should answer `403` for roles without the
  permission.

## [1.2.0] — 2026-11-13

### Added

- Theme configurator in Settings → Appearance: six accent colors (indigo, blue, emerald, violet,
  rose, orange), all WCAG AA in light and dark mode, and comfortable / compact density. Saved in the
  browser and applied before Angular boots, with no flash.
- Users: edit an account (name, company, email, plan, status, seats, country), delete it with a
  confirmation, and delete the selected accounts in bulk. New `UsersApi.update()` and
  `UsersApi.delete()`, in both the mock and the HTTP implementation.
- `docs/openapi.yaml`: OpenAPI 3.1 contract of every endpoint the HTTP mode expects (paths,
  parameters, JSON schemas, error codes), also published as an API reference page.

### Fixed

- Danger buttons (delete, cancel plan) are readable in dark mode: new `--app-bad-ink` token.

### Changed

- New endpoints for your backend: `PATCH /users/:id` and `POST /users/delete` `{ ids }`.

## [1.1.0] — 2026-11-13

### Added

- Users and invoices on phones: card lists with the key fields instead of wide tables, a "Sort by"
  menu and 44px tap targets.
- Settings → Appearance → **Mock API** switches to simulate a slow network or failing requests,
  with a banner while they are on: loading and error states can be tried without a backend.
- Error state with Retry on the Settings pages (profile, notifications, security), and one shared
  `<app-load-error>` component for every page.
- `demo` build configuration (`ng build --configuration production,demo`): visitors are signed in
  with the demo account, so every page of a public demo can be linked and indexed. Off by default.
- Themed checkboxes and select chevrons, bigger switches, red border on fields with an error.

### Fixed

- Billing page no longer breaks when billing data fails to load.
- Demo data: the Users list matches the Overview (paying accounts and MRR per plan), and every
  customer has a different name.
- Dark mode: brighter indigo accent, readable on its soft background (WCAG AA).
- Reports: churn rate change shown in percentage points; a change that rounds to zero is "Stable".
- Cohort retention: first column shows the cohort size and the colors span the real retention range.
- Active users chart fills its card; axis labels no longer overflow on phones.
- Status tabs show a fade when they scroll; table headers stay on one line; settings tabs and the
  phone icon in active sessions are clearer; route changes only cross-fade the page content.

### Changed

- `ReportResult.change` for `percent` metrics (churn rate) is now a difference in percentage points.
  If you connected your own API, update that value in `POST /reports/run`.

## [1.0.1] — 2026-11-13

### Fixed

- Demo data: Overview, Reports and the sign-in panel now share one revenue history
  (`core/mock/revenue-history.ts`), so MRR, growth and churn match on every page.
- Secondary text (`--app-muted`) darkened in light mode to meet WCAG AA contrast (4.5:1) on all
  surfaces; chart axis labels follow.
- Sign-in pages: promo panel uses the new `--app-brand-panel` token and brighter text, readable in
  both themes.
- Notifications menu no longer overflows the screen on phones.

### Added

- "Skip to content" link; focus moves to the page content when opening another section.
- Failed page loads (e.g. after a new deploy) reload the page once, then show an error toast
  instead of failing silently.
- KPI cards: a change that rounds to zero is shown as neutral, and churn rate changes are shown in
  percentage points (`deltaUnit: 'points'`).

### Changed

- `Kpi.delta` for `churnRate` is now a difference in percentage points (current − previous),
  not a % change. If you connected your own API, update that value in `GET /analytics/overview`.

## [1.0.0] — 2026-11-13

First public release.

### Added

- Overview page: KPI cards with sparklines, MRR growth, revenue by plan, active users,
  MRR movements and cohort retention heatmap, date range filter and CSV export.
- Users page: status tabs, search, plan and country filters, sorting and pagination kept in the
  URL, bulk CSV export, invite dialog, customer detail drawer and "view as customer".
- Reports page: report builder with chart and table, saved reports and CSV export.
- Billing page: current plan, usage meters, payment method form, plan comparison, plan change and
  cancel/resume flows, invoice history.
- Settings: profile with photo upload, notifications, appearance and security tabs.
- Auth: login, registration, forgot/reset password, onboarding wizard, guards and HTTP interceptor.
- Command palette (Ctrl/⌘ K), notification feed, in-app 404 page.
- Light, dark and system themes; responsive layout with collapsible sidebar and mobile drawer.
- Swappable API layer (mock data or HttpClient) with one switch in `app.config.ts`.
- Unit tests (Vitest) and end-to-end tests (Playwright).
- "Support rrstudio" button (Ko-fi) and optional "Download free" button, configured in
  `src/app/config/links.ts`.
