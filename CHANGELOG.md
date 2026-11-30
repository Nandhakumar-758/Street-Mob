# Changelog — Street Mob Clothing Billing

## [1.1.0-dev] — Phase 2: Logo & branding (development only, not deployed)

### Added
- Official logo integrated (artwork unmodified, only resized/compressed): login, loading screen, desktop sidebar, mobile header (monogram crop), favicon, Apple touch icon, PWA icons.
- Optimised assets in `public/brand/` (WebP + PNG) and `public/` (favicons, 180/192/512 icons).
- Brand design tokens (CSS variables) for dark theme (default) and light theme.
- Dark/light theme toggle in the top bar, remembered per browser.
- Mobile menu scrim (tap outside to close); aria-labels on icon buttons; keyboard focus ring; reduced-motion support.
- `.env.example`, `.gitignore`, `CHECKLIST.md`.
- Web manifest now has icons, `#0D0D0D` theme colour, scope.

### Changed
- Stylesheet rewritten around tokens: red accent replaced with brand gold; all existing class names preserved. Business name/tagline in browser title, top bar and footer.

### Fixed
- Horizontal overflow at 360px and 390px on the billing page (grid column and cart row sizing).
- Heading font fallback when Google Fonts is unreachable.

### Unchanged (preserved)
- All v1.0 functionality: billing, products, dashboard, sales history, Excel/PDF reports, Supabase optional sync.

## [1.0.0] — Original upload
- Quick billing, product setup, Cash/UPI, flat discount, dashboard, sales history, reports, PWA manifest.
