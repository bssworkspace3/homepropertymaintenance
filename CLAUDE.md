# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install dependencies
npm install

# Start dev server (opens Expo CLI — press w for web, a for Android, i for iOS)
npx expo start

# Run directly on a platform
npx expo start --web
npx expo start --android
npx expo start --ios
```

There are no test or lint scripts configured. TypeScript checking runs via the `tsc` compiler using `tsconfig.json` (strict mode).

## Environment

The app requires a `.env` file at the project root with:

```
EXPO_PUBLIC_SUPABASE_URL=...
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
```

These are read in [lib/supabase.ts](lib/supabase.ts) via `process.env.EXPO_PUBLIC_*`.

## Architecture

### Routing — Expo Router (file-based)

`app/` uses Expo Router's file-system routing:

- `app/_layout.tsx` — root layout; handles Supabase session detection and redirects unauthenticated users to `/(auth)/login`
- `app/(auth)/` — login, signup, forgot-password screens (no tab bar)
- `app/(tabs)/` — main app: `index.tsx` (dashboard), `finance.tsx`, `vehicles.tsx`
- `app/vendors.tsx` — standalone vendors screen

### State Management — Zustand

All client state lives in `stores/`. Each store wraps Supabase queries and exposes typed actions. The pattern is:

```ts
export const useFooStore = create<FooStore>((set) => ({
  items: [],
  fetchItems: async (propertyId) => { /* supabase query → set() */ },
  addItem: async (item) => { /* insert → set() */ },
}));
```

Stores are barrel-exported from `stores/index.ts`. The exception is `notesStore` — it is **in-memory only** (no Supabase, no persistence); notes are lost on app reload.

### Data Model — Supabase + RLS

`lib/schema.sql` is the source of truth for the database schema. All tables use Row Level Security with `auth.uid() = user_id` policies.

The core hierarchy:

```
auth.users
  └── properties          (user owns multiple properties)
        ├── categories     (HVAC, Appliances, etc.)
        │     ├── tasks
        │     └── subcategories  (e.g. Kitchen → Refrigerator)
        │           └── appliances
        │                 ├── appliance_tasks
        │                 └── appliance_media
        ├── reminders
        ├── recurring_bills
        ├── repairs
        └── vehicles
vendors  (scoped to property_id + user_id)
```

**Selected property** is persisted to `AsyncStorage` by `propertyStore` and loaded on startup. All data fetches pass `selectedPropertyId` as the filter key.

**New property setup**: `lib/propertySetup.ts` runs automatically after a property is created — it seeds 5 default categories (HVAC, Appliances, Lawn/Garden, Security/Camera, Plumbing) and 10 default appliance subcategories.

**Demo data**: `lib/seed.ts` (`seedDemoData`) runs on first load to populate sample data. It checks for existing data before inserting.

### Type mapping caveat

`lib/types.ts` defines camelCase TypeScript types (e.g. `categoryId`, `dueDate`). However, Supabase returns snake_case column names (`category_id`, `due_date`). Stores and screen code often handle both forms — you'll see patterns like `bill.next_due_date ?? bill.nextDueDate`. Be consistent with whichever form the store already uses when adding new fields.

### Styling

The project uses **inline React Native `StyleSheet`-equivalent styles** (plain objects passed to `style=`) rather than NativeWind className strings, despite NativeWind being installed. All colors come from `constants/Colors.ts` via the `Colors` object. Do not introduce Tailwind `className` usage — use `Colors.*` and inline styles instead.

### Platform layout differences

`app/(tabs)/_layout.tsx` detects `Platform.OS === 'web' || width >= 768` to switch between:
- **Web**: horizontal top tab bar (`WebTabBar`), wider two-column layouts in screens
- **Mobile**: bottom tab bar (`MobileBottomBar`), single-column stacked layout

Screen components use `useWindowDimensions()` to apply responsive layout breakpoints (typically at `width >= 900` or `width >= 1024`).

---

## Project Rules — Must Follow Always

### Modal / Dialog Standard — NEVER BREAK THIS

ALL modals are CENTER MODALS. No bottom sheets. No slide-up panels. Ever.

- `animationType="fade"`
- `justifyContent: 'center'`, `alignItems: 'center'`
- `borderRadius: 16` on all 4 corners — never top corners only
- Header is sticky — title LEFT, Save button + X button RIGHT
- NO Cancel text button anywhere — X circle is the only way to close
- No buttons at the bottom of ScrollView

```typescript
// Modal outer backdrop
{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 16 }

// Modal container
{ backgroundColor: Colors.card, borderRadius: 16, width: '95%', maxWidth: 560, maxHeight: '85%', overflow: 'hidden' }

// Modal header
{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border }
// Left: title text
// Right: Save button (green) + X circle button (gray outlined)
```

### Colors

NEVER hardcode hex values. Always use `Colors.*` from `constants/Colors.ts`.

### Supabase

- Web: `storage: undefined` — NEVER AsyncStorage on web or you get 403 errors
- All Supabase calls inside Zustand stores only — never directly in components
- Always insert `user_id: session.user.id` on every DB insert
- Handle both snake_case and camelCase: `(obj as any).snake_case ?? obj.camelCase`

### No Form Tags

NEVER use `<form>` tags. Use `onPress` and `onChangeText` only.

### Reminder Color Bars

- Red (`Colors.danger`) = overdue (past due date)
- Orange (`Colors.warning`) = due soon (within 7 days)
- Gray (`Colors.border`) = pending
- Read due date as: `(reminder as any).due_date ?? reminder.dueDate`

### AI Scan

Uses Anthropic Claude API `claude-sonnet-4-20250514`.
Auto-filled fields: green border + `#F0FDF4` background.
Show: "AI filled X fields — review and edit below".

### Responsive Breakpoints

```
< 768px    → mobile
768-1023px → tablet
>= 1024px  → desktop
```

Use `useWindowDimensions()` always.

### Property Switch

When property switches — ALL stores must re-fetch data for the new `propertyId` immediately.

### Response Style — TOKEN SAVING — STRICTLY ENFORCED

NEVER do any of these:
- Give a summary after completing a task
- List files you changed
- Explain what you did
- Use phrases like "Here's what I did", "In summary", "I've updated", "Summary of what changed", "Changes made"
- Add bullet points describing changes

ALWAYS do this:
- Say only "Done" when task completes successfully
- Report errors only if something failed
- Wait for the next instruction

This rule has no exceptions. Even for large changes. Even if you think it's helpful.

---

## UI Standards & Requirements

### Column Headers

- Column headers in all tables must support sorting on click (toggle asc/desc).

### Modal Buttons (Save / Close / Delete)

- Action buttons (Save, Delete) go in the **top-right header** — never at the bottom of a ScrollView.
- Never show two close controls simultaneously (e.g. no "Close" button alongside an X icon) — the **X circle** is the only way to close a modal.

### Calendar / Date Inputs

- Every date field must offer a calendar picker with easy year, month, and day selection.
- Date format is always `mm/dd/yyyy`.
- Auto-format manual entries: `03302026` → `03/30/2026` (insert `/` separators automatically).
- Show an inline error message beneath the field if the entered format is invalid.
- Clicking outside the calendar widget must close it.

### Attachments & Photos

- Allow selecting and uploading multiple files or photos simultaneously.
- Wherever a photo option exists, also provide the ability to take a picture and auto-fill relevant fields from that photo (AI scan).
- All uploaded photos must be displayed in a dedicated **Photos** section within the form/modal.

### Search Bar

- Use a rounded input with a leading search icon (`borderRadius: 999`).
- Remove any square focus ring/outline while the user is typing — no visible box border on focus.

### Vertical Scroll

- Add a visible vertical scrollbar wherever a list or table can overflow its container.

### Table View

- Display a **Total** row at the bottom of every table.
- Total value must be shown in `Colors.success` (green).

### Delete Confirmation

- Every delete action must show a confirmation dialog before proceeding: *"Are you sure you want to delete this?"*

### Filter

- Always use an **outlined filter icon** (not filled) to trigger filters.
- Filters must render as an **inline dropdown** — never open a new modal or dialog.
