# Frontend Architecture & Design Tokens

## Styling Strategy

- Web: **Tailwind CSS**.
- Mobile: **NativeWind** (Tailwind for React Native).
- Primitives: Shared components in `packages/ui-web` and `packages/ui-native`.
- **Restyle Contract**: Zero hardcoded hex colors or pixel spacings in feature screens. All styling uses tokens.

## Architecture

- Web (`apps/erp-web`): Next.js App Router, React 19, Tailwind, TanStack Query for data fetching (§2.2).
- Mobile (`apps/customer-mobile`, `apps/engineer-mobile`): Expo + Expo Router, NativeWind, TanStack Query.
- L1 UI talks to the backend only through `packages/api-client` (gateway only); no direct service DB access, no business rules in screens.
- i18n and RTL handled in `packages/i18n` (ar default, en); `dir="rtl"` driven by locale.

## Design Tokens (Source of Truth)

- **Colors**: `primary`, `secondary`, `accent`, `neutral`, `error`, `success`.
- **Spacing**: T-shirt sizing (xs, sm, md, lg, xl) mapping to 4px grid.
- **Typography**: IBM Plex Sans Arabic (Web) / Noto Sans Arabic (Mobile).
- **Radii**: defined in the Tailwind preset / NativeWind theme (assumption: small/medium/large scale, exact values to be pinned in the preset).
- **Elevation**: defined in the Tailwind preset / NativeWind theme (assumption: shadow tokens, exact values to be pinned in the preset).
- **Motion**: defined in the Tailwind preset / NativeWind theme (assumption: duration/easing tokens, exact values to be pinned in the preset).
- Tokens live in `packages/ui-web` (Tailwind preset) and `packages/ui-native` (NativeWind theme). No hard-coded hex colors or pixel spacings in feature screens.

## Shared Primitives

- `Button` — variants: primary, secondary, ghost, destructive.
- `Input` — variants: default, error.
- `Select` — variants: default, error.
- `Card` — variants: default, elevated.
- `Table` — variants: default, compact.
- `Modal` — variants: default, confirm.
- `Toast` — variants: success, error, info, warning.
- `EmptyState` — variants: default.
- `ErrorState` — variants: default, retry.
- `Skeleton` — variants: text, block, circle.

## How to Restyle

1. Change color role values in the Tailwind preset (`packages/ui-web`) and the NativeWind theme (`packages/ui-native`).
2. Change spacing scale, radii, typography, elevation, motion in the same token files.
3. Update shared primitives only if a new variant is needed; never edit feature screens for a restyle.
4. Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, and visual checks.

## RTL and i18n

- Driven by `dir="rtl"` attribute.
- Use logical properties: `ms-4` (margin-start) instead of `ml-4`.
- On web, `dir="rtl"` reverses `flex-row` automatically; use logical properties, not `flex-row-reverse`.
- On mobile, RTL is handled via React Native `I18nManager`, not `dir`.
- Arabic (ar) default, English (en) secondary. Translations in `packages/i18n`.
- Arabic-Indic digits accepted on input and normalised (§2.5 #9); display policy per §2.5 #7.

## Auth

- Web: server-side route handlers + httpOnly, Secure, SameSite cookies; no tokens in `localStorage`.
- Mobile: `expo-secure-store` for tokens.

## States

- Every screen has loading, empty, error, forbidden and offline-detected states.
- Mobile apps are online-only: blocking "no connection" state, no queue, no offline cache, no persisted offline cache.
- Never show success before server confirmation; idempotency keys prevent duplicates on retry.

## Accessibility

- Keyboard accessibility, form validation messages in both languages (ar/en).
- WCAG 2.1 AA; axe checks in Playwright per Phase 14.

## Mobile Specific

- Secure storage: `expo-secure-store` for tokens.
- Camera/upload: photo capture and upload with retry (resumable), no offline queue.
- Deep links: handled by Expo Router (assumption: scheme configured per app).
- Push notifications: via Expo push (assumption: FCM/APNs providers undecided).
- Force-update: blocking "update required" screen (localized) driven by `GET /v1/app-config` (`minSupportedVersion`, `recommendedVersion`, `maintenanceMode`, store URLs); check on launch and resume.

## Product Analytics (Customer App only)

- Google Analytics 4 via Firebase Analytics, Customer App only (§2.5 #12).
- Collection off until user consents; consent withdrawable.
- Never send PII (name, phone, email, national ID, internal ids, free text).
- Typed event catalog in `packages/contracts`; test rejects unknown events/parameters. Funnel events: sign-up, login, explore, contract request started/submitted/failed.
- Behind a feature flag; not used in ERP web or Engineer App.
- Firebase project/config files owner-provided, never committed, injected at build time.
