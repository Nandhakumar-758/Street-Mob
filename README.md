# STREET MOB Billing v1.0

A responsive quick-billing web app for STREET MOB. Includes product setup, fast cart billing, Cash/UPI payment selection, sales history, dashboard totals, and Excel/PDF report exports.

## Run locally

1. Install Node.js LTS (18 or newer).
2. Extract this project folder.
3. Open the folder in VS Code.
4. Run:

```bash
npm install
npm run dev
```

5. Open the localhost URL printed by Vite.

## Important: local preview vs shared multi-device mode

Without Supabase credentials, the app runs in **local preview mode** and stores records in that browser's local storage. Those records do not automatically appear on another device. Do not use local preview as the permanent live store database.

To enable shared multi-device records:

1. Create a Supabase project.
2. In Supabase Authentication, create the owner's email/password account.
3. Copy the project's URL and anon/public key into a new `.env` file using `.env.example` as the template.
4. In `supabase-schema.sql`, replace `YOUR_AUTH_USER_UUID` with the owner's actual Auth user UUID, then run the SQL in Supabase SQL Editor.
5. Restart the Vite server (`Ctrl+C`, then `npm run dev`).
6. Sign in with the owner account.

Never put a Supabase service-role key in this frontend project. Use only the anon/public key; database access is restricted by Row Level Security policies.

## Current scope

- Quick product selection and cart
- Optional customer name
- Cash / UPI selection
- Flat rupee discount
- Saved bill number and timestamp
- Product management
- Dashboard and sales history
- Date-range reports
- Excel workbook with Summary and Bill Items sheets
- PDF sales summary
- Responsive layout / installable PWA manifest

## Not yet included

- GST invoice compliance
- Inventory quantity tracking / automatic stock deduction
- Receipt thermal-printer integration
- Offline-to-cloud synchronization queue
- Multiple staff accounts and roles
- Expense management

These should be added after confirming the store's exact workflow. The current local preview is useful for testing the UI; production multi-device operation requires Supabase setup and a deployed HTTPS site.
