# Frontend Architecture & Design Tokens

## Styling Strategy

- Web: **Tailwind CSS**.
- Mobile: **NativeWind** (Tailwind for React Native).
- Primitives: Shared components in `packages/ui-web` and `packages/ui-native`.
- **Restyle Contract**: Zero hardcoded hex colors or pixel spacings in feature screens. All styling uses tokens.

## Design Tokens (Source of Truth)

- **Colors**: `primary`, `secondary`, `accent`, `neutral`, `error`, `success`.
- **Spacing**: T-shirt sizing (xs, sm, md, lg, xl) mapping to 4px grid.
- **Typography**: IBM Plex Sans Arabic (Web) / Noto Sans Arabic (Mobile).

## RTL Handling

- Driven by `dir="rtl"` attribute.
- Use logical properties: `ms-4` (margin-start) instead of `ml-4`.
- `justify-start` / `flex-row-reverse`.
