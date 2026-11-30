# Development Checklist & Phase 1 Analysis

Legend: ✅ done · 🔧 in progress · ⬜ pending · ⚠️ needs your decision

## Existing stack (verified from source)
- Frontend: React 18 + Vite 6, single file `src/main.jsx` (~175 lines, all pages in one component), one `style.css`.
- Data: optional Supabase (Postgres + Auth + RLS). Without `.env` it silently falls back to browser localStorage.
- Libraries: jsPDF (PDF), SheetJS `xlsx` (Excel), lucide-react (icons).
- Schema: 3 tables (`products`, `sales`, `sale_items`), single-owner RLS policy.
- Baseline `npm run build`: passes. No tests, no lint config, no backend code.

## Working features (inspected)
Quick billing, product add/edit/delete, categories (5 fixed), size/colour as free-text lists, Cash/UPI, flat ₹ discount, cash-received/change, dashboard (today only), sales history, date-range reports, Excel + PDF export, PWA manifest, optional Supabase login.

## Bugs / risks found in v1.0
| # | Severity | Finding |
|---|---|---|
| 1 | High | Bill saved as two separate inserts (sale, then items); a failure leaves a bill with no items. Not transactional. |
| 2 | High | Bill number uses `Math.random()`; collisions possible. Double-click on SAVE can create duplicate bills. |
| 3 | High | RLS policy is `for all`: the owner (or a compromised session) can edit/delete finished sales. Violates your audit rule. |
| 4 | High | Products are hard-deleted; sale items only null the link. Your rule says archive instead. |
| 5 | High | `npm audit`: jsPDF (critical, several advisories) and `xlsx` 0.18.5 (high, no npm fix; SheetJS distributes fixes outside npm). |
| 6 | Medium | Logout leaves previous data in memory and localStorage; shared device shows prior records. |
| 7 | Medium | `today` is computed once at load, so the dashboard won't roll over at midnight on a long-open tab. |
| 8 | Medium | Dashboard "Cash received" sums bill totals, not cash received, and ignores discounts/change. |
| 9 | Medium | Adding the same product twice creates separate lines instead of incrementing quantity. |
| 10 | Medium | Price/discount are JS floats (no paise-safe arithmetic); discount only clamped, not validated server-side. |
| 11 | Medium | All sales loaded into the browser; no pagination; filtering client-side. |
| 12 | Low | Local-preview mode has no login, so anyone with the device can use it. |
| 13 | Low | Fonts loaded from Google at runtime (external dependency; fine for dev). |

## ⚠️ Decision needed: architecture
Your spec requires roles, stock, transactional billing, returns, audit logs, migrations and backups, and says not to use localStorage as the primary database. The existing stack (Supabase) can do this using Postgres tables, RLS per role, and SQL functions (RPC) for atomic billing. Options:
- **A. Stay on Supabase (recommended: keeps your stack).** Needs a free Supabase project for development; I write migrations + RPC functions. I cannot test against your project from here, so DB logic would be verified in a local Postgres only.
- **B. Local Node/Express + SQLite backend.** Fully testable here and runs on your laptop with no account, but is a stack change (and later hosting differs).
Until you choose, I continue with front-end work that applies to both.

## Phase status
| Phase | Status |
|---|---|
| 1 Analysis | ✅ (this file) |
| 2 Logo & branding | ✅ logo everywhere in the app, theme tokens, light/dark. ⬜ logo on invoice/PDF (needs invoice phase), ⬜ Business Settings page |
| 3 UI/UX (bottom nav, skeletons, confirm dialogs, sticky checkout) | ⬜ |
| 4 Core billing (variants, stock, GST, invoices, barcode) | ⬜ |
| 5 Customers, suppliers, returns, expenses, reports | ⬜ |
| 6 Backend/DB/auth/roles/security | ⬜ blocked on decision above |
| 7 Testing | ⬜ |
| 8–10 Review, approval, deployment | ⬜ deployment not started, by your rule |

## Manual verification still needed (not run)
Real-device check on Android/iPhone, printing, camera scanner, Supabase connection.
