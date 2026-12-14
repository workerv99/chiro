# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Development
npm install
npm run start            # Expo dev server (Android + Web)
npm run android          # Run on Android emulator/device
npm run lint             # ESLint

# Desktop (Tauri, needs Rust)
npm run desktop:dev      # Tauri dev window (starts Expo web on port 8081)
npm run desktop:build    # Installer for the current OS
(cd src-tauri && cargo test)  # Rust tests (SQL guard, DB merge)

# Database
npm run sqlite:seed      # Seed local SQLite with sample data
```

## Architecture

This is an **offline-first expense tracker** (control de gastos) targeting Android (via Expo/React Native) and Desktop (via Tauri). Uses Expo Router for file-based navigation.

### Domain model

Three SQLite tables, defined in `utils/dbInit.ts` (shared schema):

- **account** — wallets/accounts (`account_id`, `name`, `currency`)
- **category** — transaction categories (`category_id`, `name`, `color`, `icon`, `type: income|expense`)
- **expense** — transactions (`expense_id`, `description`, `amount`, `date: YYYY-MM-DD`, `type: income|expense`, FK to category + account)

Dates are stored as ISO `YYYY-MM-DD` in the DB. The UI displays and accepts `DD/MM/YYYY`; conversion happens at the screen level.

### Platform split

Metro's extension convention drives which file is used per platform:

| File | Used on |
|------|---------|
| `utils/db.native.ts` | Android — wraps `expo-sqlite` sync API in Promises |
| `utils/db.ts` | Desktop — proxies calls via `window.desktopDB` (Tauri `invoke`, see `utils/desktopBridge.ts`) |
| `app/login.native.tsx` | Android — uses `@react-native-google-signin/google-signin` (native SDK) |
| `app/login.tsx` | Web/Desktop — uses Firebase `signInWithPopup` / Tauri OAuth window (`auth_google_oauth`) |
| `components/AdBanner.tsx` | Native — `react-native-google-mobile-ads` |
| `components/AdBanner.web.tsx` | Web/Desktop — stub |

### SQLite layer

Both platforms expose the same async interface (`getAllAsync`, `getFirstAsync`, `runAsync`, `execAsync`). Schema is initialized from `utils/dbInit.ts`. On desktop, the Rust backend (`src-tauri/src/db.rs`, `rusqlite`) holds the connection and exposes it as Tauri commands (`db_exec`, `db_run`, `db_get_all`, `db_get_first`, …). `utils/desktopBridge.ts` sends the schema from `utils/dbSchema.ts` once (`db_init`) and installs `window.desktopDB/desktopFS/desktopDrive/desktopAuth`. `src-tauri/src/sql_guard.rs` only lets plain data statements through.

Desktop DB file: `<config dir>/Chiro/gastos.db` (same folder Electron used, so existing data is kept).

### State management

`utils/context.tsx` — `ExpensesProvider` / `useExpenses` — all CRUD for expenses, categories, and accounts. All operations call `db.*` directly; no network calls for data. Key methods: `fetchExpenses(year, month)`, `createExpense`, `updateExpense`, `deleteExpense`, `getExpense`, `getCategories`, `createCategory`, `getAccounts`, `createAccount`, `getMonthSummary(year, month)`, `searchExpenses`.

### Auth

`utils/authContext.tsx` — `AuthProvider` / `useAuth` — Firebase Google Sign-In with a guest mode fallback persisted via `AsyncStorage`. A `licenses/{uid}` Firestore document controls the `licensed` flag (gates ad removal). The root layout wraps the app in `AuthGate`, which redirects unauthenticated non-guest users to `/login`.

Provider nesting in `app/_layout.tsx`:
```
I18nProvider → AuthProvider → ExpensesProvider → GestureHandlerRootView → AuthGate
```

### Screens

| Route | File | Purpose |
|-------|------|---------|
| `/` | `app/(tabs)/index.tsx` | Month selector, income/expense/balance summary, transaction list, add modal |
| `/config` | `app/(tabs)/config.tsx` | Language, categories, accounts, DB backup, user/upgrade |
| `/expense/[id]` | `app/expense/[id].tsx` | Edit or delete a transaction |
| `/login` | `app/login.tsx` / `login.native.tsx` | Google OAuth + guest mode |

### i18n

`utils/i18n.tsx` — `I18nProvider` / `useI18n` — two languages (es/en), auto-detected from `Intl.DateTimeFormat`. Language stored via `localStorage` (web) or `expo-secure-store` (native). Translation keys: `t.tabs.*`, `t.common.*`, `t.expenses.*`, `t.summary.*`, `t.config.*`.

### Environment

`app.config.js` reads from `.env`:
- `ADMOB_ANDROID_APP_ID`
- `ADMOB_IOS_APP_ID`
- `EXPO_PUBLIC_PAYPAL_ME`
- `EXPO_PUBLIC_LICENSE_PRICE`
- `EXPO_PUBLIC_SUPPORT_EMAIL`
