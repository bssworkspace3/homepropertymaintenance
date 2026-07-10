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

Stores are barrel-exported from `stores/index.ts`. The exception is `notesStore` — it is **in-memory only** (no Supabase, no persistence); notes are lost on app reload. **This is a known gap — do not attempt to add persistence unless explicitly asked to do so.**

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

### Platform layout differences

`app/(tabs)/_layout.tsx` detects `Platform.OS === 'web' || width >= 768`
to switch between:
- **Web**: horizontal top tab bar (`WebTabBar`), two-column layout in
  screens (see Web Two-Column Layout Standard below)
- **Mobile**: bottom tab bar (`MobileBottomBar`), single-column stacked
  layout

Screen components use `useWindowDimensions()` to apply responsive layout
breakpoints (typically at `width >= 768`).

### Web Two-Column Layout Standard

All main tab screens (HomeMaintenance, HomeFinance, Vehicles) on web
(width >= 768) use a **two-column layout**:

Left column (flex: 1, ~70%):
- KPI / summary strip
- Category grid
- All main tables and lists
- Asset lifecycle tracker

Right sidebar (fixed 300px on desktop, 260px on tablet):
- Emergency info card
- Notes card
- Vendor directory card
- Document vault card
- Quick actions card

**Rules — never break these:**

1. **Left column takes flex: 1.** Right sidebar is fixed 300px on
   width >= 1024, fixed 260px on width 768–1023. Never use percentages
   or flex fractions for the sidebar width.

2. **Left column contains all primary content:** KPI strip, category
   grid, all expandable-row tables and lists, charts, lifecycle tracker.

3. **Right sidebar contains all supporting content:** emergency info,
   notes, vendor directory, document vault, and any tab-specific
   summary cards. Never put Quick actions in the sidebar — add
   actions belong on the section/group header rows instead (see
   Add Button Standard below).

4. **Right sidebar scrolls independently** from the left column.
   Use overflow-y: auto on the sidebar so both columns scroll separately.

5. **On mobile (width < 768):** collapse to a single column. Right
   sidebar content moves below all left column content. Do not hide
   sidebar content on mobile — reflow it below.

6. **No three-column layouts anywhere.** The previous left-col /
   center-col / right-col three-column pattern is removed. If any
   screen still uses three columns, convert it to two.

7. **Build one shared TwoColumnLayout component** at
   `components/layouts/TwoColumnLayout.tsx` and use it on all three
   tab screens. Do not implement the two-column split separately per
   screen.
---

### Global Reminders Bell Standard

One single reminders bell icon is shown in the top-right of the
global app header. It is the only reminders entry point in the
entire app.

**Rules — never break these:**

1. **One bell, one place.** The reminders bell lives in the global
   top bar only — the same bar that contains the app title, search,
   Photos button, and property selector. It must never appear
   anywhere else.

2. **Badge count.** Show a red badge with the count of overdue +
   due-soon reminders across all tabs and all vehicles. Update in
   real time when reminders change.

3. **Tap behavior.** Tapping the bell opens a dropdown panel
   anchored below the bell icon. The panel shows all active
   reminders across the entire app (not filtered to the current
   tab), sorted by urgency: overdue first (Colors.danger bar),
   due soon next (Colors.warning bar), upcoming last (Colors.border
   bar). Each reminder shows: name, which tab/category it belongs
   to, due date, days-until colored per Reminder Color Bars rule.
   A "+ Add" button sits in the panel header (per Add Button
   Standard). A "View all reminders →" link at the bottom of the
   panel opens a full reminders screen.

4. **No reminder cards, widgets, or sections anywhere else.**
   Remove any reminder card, reminder widget, reminder section, or
   reminder list that appears inside a tab screen, a sidebar, a
   category view, or an expanded row. Reminders are always accessed
   via the global bell only.

5. **Exception — inline reminder badge on a row.** A single small
   badge or text on a category row or expanded row that says e.g.
   "🔔 Coils · Jul 14" is acceptable as a glanceable indicator.
   This badge must be read-only and non-interactive — tapping it
   opens the global reminders panel, not a local reminder modal.
   It is not a reminder card or section.

### Global Search Standard

One single search input is shown in the top-right of the global
app header. It is the only search entry point in the entire app.

**Rules — never break these:**

1. **One search, one place.** The search input lives in the global
   top bar only. It must never appear inside a tab screen, a
   sidebar, a category view, a modal, or any other location.

2. **Scope.** Global search searches across everything: all
   maintenance categories and their items, all bills, all repairs,
   all vendors, all vehicles, all inventory items, all notes.
   Results are grouped by type (Categories, Bills, Repairs,
   Vendors, etc.) in a dropdown results panel below the input.

3. **Appearance.** Rounded input (borderRadius: 999) with a leading
   search icon. No visible border on focus per Search Bar standard.
   Placeholder: "Search…". On mobile the search input collapses to
   a search icon that expands on tap to a full-width input.

4. **No local search inputs anywhere else.** Remove any search bar,
   search input, or "Search…" placeholder that appears inside a
   tab screen, a category list, a modal list, or a sidebar. The
   only exception is a filter input inside a very long modal list
   (e.g. selecting a vendor from 50+ vendors) — that is a filter,
   not a search, and is styled differently (smaller, inside the
   modal only).

5. **Results panel.** Appears as a dropdown below the global search
   input. Grouped results with section headers. Tapping a result
   navigates to that item's location in the app (correct tab,
   correct expanded row). Pressing Escape or tapping outside
   closes the panel.

   ### Card Row Standard — Universal List Item Pattern

Every list item, table row, and record in the app is rendered as a
card row. There are no plain HTML/native tables anywhere. This applies
to all lists across all tabs: Appliances, HVAC, Plumbing, Electrical,
Lawn/Garden, Inspections, Pest Control, Security, Garage, Cleaning,
Home Inventory, Recurring Bills, Repair & Maintenance, Asset Lifecycle,
Vehicles Repairs, Vehicles Fuel/MPG, and any future list.

**Anatomy of a card row — never break this structure:**

1. **Left accent bar (4px wide, full row height, flex-shrink: 0)**
   Encodes the item's urgency or health at a glance via color:
   - Colors.danger (red)   = overdue / replace soon / critical
   - Colors.warning (amber) = due soon / monitor / attention needed
   - Colors.success (green) = good / current / healthy
   - Colors.border (gray)  = no data / upcoming / normal
   Never omit the accent bar. Never use it for decoration only —
   it must always map to a real status value.

2. **Body (flex: 1, padding 10px 12px)**
   - Top row: icon (34×34 rounded square) + name (font-weight 600) +
     right-aligned primary value (amount, years left, or key stat)
   - Subtitle row: brand · model · date · vendor (secondary info,
     Colors.textSecondary, font-size 10)
   - Meta row: badges (type, status, warranty, reminder) + any
     inline note preview (truncated, italic, Colors.textSecondary)
   - Bar row (only for items with lifecycle data): "Xyr left" label
     + minibar (height 4px, border-radius 2px, color matches accent)

3. **Actions (right side, flex-shrink: 0, padding-right 10px)**
   - Trash icon (Colors.danger, opacity 0.4, full opacity on hover)
   - Chevron icon (Colors.textTertiary when collapsed,
     Colors.success and rotated 180° when expanded)
   - On mobile: swipe-left reveals red Delete button (no always-
     visible trash icon on mobile collapsed rows)

4. **Expanded region (below the card row, same width)**
   - Background: Colors.backgroundSecondary
   - Border-top: Colors.border
   - On mobile: sections stack vertically as mini cards
   - On web: sections in a grid (1-col info card full width on top,
     then 3-column grid below: Repairs | Reminders | Photos & Docs)
   - Action buttons strip at top of expanded region (before cards):
     primary green button first, then secondary outlined buttons,
     Minimize link at far right
   - Each mini card has: title header (9px uppercase) + "+ Add" link
     right-aligned + body content
   - Minimize link/button at bottom of expanded region (mobile) or
     in the action strip far right (web)

5. **Selected/expanded state**
   - Row background: Colors.backgroundSuccess (light green)
   - Chevron rotates to ▲ and turns Colors.success
   - One row open at a time — expanding a new row collapses the
     previous one

**Subcategory / group headers between card rows:**
- Background: Colors.backgroundSecondary
- Left: group name (9px, uppercase, font-weight 700,
  Colors.textSecondary, letter-spacing 0.5px)
- Center: item count (10px, Colors.textTertiary)
- Right: "+ Add" (10px, font-weight 600, Colors.success)
- Border-bottom: Colors.border

**Section footer (bottom of every list):**
- Background: Colors.backgroundSecondary
- Left: item count + attention count
  e.g. "5 items · 0 need attention"
- Right: total value or total amount in Colors.success, font-weight 600
  e.g. "$2,198 total value" or "$700 total"
- Only financial lists show a monetary total. Non-financial lists
  show item count only on both sides.

**Section header (top of the list, above all rows):**
- Title: emoji + section name + count badge (Colors.backgroundSecondary)
- Badges: key summary stats inline (e.g. "$300/mo", "$700 YTD",
  "$2,198 value") — same badge style as Table View header badges
- Far right: "+ Add" link (Colors.success)
- Filter pills on a second line below the header when filters exist

**Expanded detail mini card fields by record type:**

| Record type | Info grid fields | Extra mini cards |
|---|---|---|
| Appliance / category item | Brand, Model, Serial, Manufacturer, Purchased, Price, Warranty until, Location, Notes | Repairs · Reminders · Photos & docs |
| Recurring Bill | Vendor, Frequency, Amount, Next due, Payment method, Notes | Payment history · Receipt photos |
| Repair / Maintenance | Type, Category, Vendor, Date, Amount, Notes | Repair photos |
| Home Inventory | Category, Brand, Model, Serial, Purchase date, Value, Insured, Location, Notes | Photos |
| Asset Lifecycle | Category, Installed, Expected life, Remaining, Warranty, Status | — |
| Vehicle Repair | Vehicle, Shop, Mileage, Date, Amount, Notes | Repair photos |
| Vehicle Fuel log | Vehicle, Date, Gallons, Cost, Odometer, MPG | — |

**One shared component:**
Build a single CardRow component at components/CardRow.tsx and use
it for every list. The inner expanded detail content is passed as
a prop so each record type customises its sections while sharing
the card shell, accent bar, chevron, expand/collapse, swipe-delete,
and footer. Do not implement card rows separately per screen.

### Add Button Standard — Universal Pattern

Every section, group, and table in the app that allows adding a new
record must follow this pattern for the add action. This applies to
all tabs and all screens.

**Rules — never break these:**

1. **Add button lives on the section/group header row — not in a
   sidebar, not in a separate Quick actions card.**
   Every group header that contains records the user can add to must
   have an inline "+ Add" button on the right side of that header row.

2. **Format:** always the exact text "+ Add" — nothing else. No
   "+ Add bill", no "+ Add vehicle", no "+ Add repair". Just "+ Add".
   Style as a small tappable text link in Colors.success (green) or
   a minimal outlined pill in the same color.

3. **Position:** always flush right on the same line as the section/
   group title. Never below the section, never in a floating button,
   never in a sidebar card.

4. **On mobile and web:** the "+ Add" button appears in the same
   position on both platforms — right side of the group/section
   header. On mobile it is a tappable text link. On web it is the
   same tappable text link or a small outlined pill button.

5. **What it opens:** tapping "+ Add" always opens a center modal
   for that section's record type. The modal title identifies what
   is being added (e.g. "Add service", "Add bill") — not the button.

6. **Remove all Quick actions sidebar cards** from every tab. If a
   Quick actions card currently exists in the sidebar, remove it and
   ensure every section that needs an add action has its own
   "+ Add" button on its header row.

7. **Floating action buttons (FAB):** do not use a floating + button
   anywhere. All add actions are inline on section headers only.

## Project Rules — Must Follow Always

### Expandable Row Standard — Universal List Pattern

Every list and table in the app uses **expandable rows** as the primary
way to reveal record details without navigating away. This applies to:
category item lists (Appliances, HVAC, Plumbing, Electrical, Lawn/Garden,
Inspections, Pest Control, Security, Garage, Cleaning), Home Inventory,
Recurring Bills, Repair & Maintenance, Asset Lifecycle & Warranty Tracker,
and the Vehicles Repairs and Fuel/MPG tables.

**Rules — never break these:**

1. **No permanent side panels. No new screens for detail.**
   Never pin a detail panel beside a list. Never push a new screen
   just to show record detail. The list is always full-width and the
   user never leaves the current screen to read a record's details.

2. **Rows expand in place — full detail inline.**
   Clicking/tapping a row expands it to show the complete record detail
   directly beneath the row header, pushing later rows down. This is
   not a short preview — it is the full detail: all information fields,
   photos, repairs/service history, reminders, and documents, all
   rendered inline. The user scrolls the main page to read everything.

3. **Chevron on the row header is the expand/collapse toggle.**
   It rotates to ▲ when expanded. A "▲ Minimize" button at the very
   bottom of the expanded region also collapses the row. Both controls
   do the same thing.

4. **One row open at a time.**
   When the user expands a new row, collapse the previously open one.

5. **Selected row is visually highlighted.**
   Use Colors.backgroundSuccess (light green) on the row header when
   expanded so the user always knows which item is open.

6. **Action buttons appear at the top of the expanded region.**
   Place the primary actions (e.g. Log service, Edit fields, Scan/Photo)
   in a horizontal strip immediately below the row header, before any
   detail cards. This makes them reachable without scrolling through
   the detail.

7. **Layout of expanded detail differs by platform:**

   Mobile (width < 768):
   - Sections stack vertically in this order:
     1. Action buttons strip
     2. Information (2-column field grid)
     3. Photos
     4. Repairs / Service history
     5. Reminders
     6. Documents
   - Each section is a rounded card with a title header and an
     inline "+ Add / + Upload / Edit fields" link on the right.
   - A "▲ Minimize" button sits below the last section.

   Web (width >= 768):
   - Action buttons strip spans full width above the cards.
   - Below the strip: a 3-column card grid:
     · Left card: Information (2-column field grid inside the card)
     · Center card: Repairs/Service history + Photos section below it
     · Right column: two stacked cards — Reminders on top, Documents below
   - "▲ Minimize" sits at the far right of the action strip.

8. **Same behavior on web and mobile.**
   Expand/collapse is identical at every breakpoint. Only the card
   layout density differs (stacked on mobile, 3-column grid on web).

9. **Row actions (delete/edit menu) stay on the collapsed row.**
   Delete (swipe-left on mobile, trash icon on web) and the ⋯ overflow
   menu work without expanding the row.

10. **One shared component.**
    Build a single reusable `ExpandableRow` / `ExpandableListItem`
    component and use it for every list. Do not implement expand/collapse
    separately per screen. The inner detail layout is passed as a prop
    or slot so each record type can customize its sections while sharing
    the expand/collapse shell.

**Expanded detail sections by record type:**

| List | Information fields | Extra sections |
|---|---|---|
| Category items (Appliances etc.) | Brand, Model, Serial, Manufacturer, Purchased, Price, Warranty until, Location, Notes | Photos · Repairs · Reminders · Documents |
| Home Inventory | Category, Brand, Model, Serial, Purchase date, Value, Insured, Location, Notes | Photos |
| Recurring Bills | Vendor, Frequency, Amount, Next due, Payment method, Notes | Payment history (inline, see Recurring Bills rule) · Receipt photos |
| Repair & Maintenance | Type, Category, Vendor, Date, Amount, Notes | Repair photos |
| Asset Lifecycle tracker | Category, Installed, Expected life, Remaining, Warranty, Status | — |
| Vehicles Repairs | Vehicle, Shop, Mileage, Date, Amount, Notes | Repair photos |
| Vehicles Fuel/MPG | Vehicle, Date, Gallons, Cost, MPG, Mileage | — |

**Recurring Bills — expanded row payment history (important):**

When the user expands a Recurring Bill row the expanded detail must
include a Payment history section (after the bill summary info):
- Newest-first chronological list of every past payment.
- Each entry: date paid, amount paid, status badge (Paid / Late /
  Missed), receipt photo thumbnail if attached.
- Show last 5 by default; "Show all →" expands the rest inline
  (no navigation, no modal).
- Empty state: "No payments logged yet — tap to record a payment."
- "+ Log payment" button opens a center modal (date, amount, status,
  optional receipt photo).
- Do not navigate or open a modal just to show the history itself.

**Delete in lists:**
- Mobile: swipe-left reveals red Delete action.
- Web: trash icon on row (visible on hover, always visible on touch).
- Both: confirm dialog naming the specific entry →
  "Entry deleted · Undo" toast for 4 seconds.
- Works from the collapsed row — no need to expand first.

---

### Navigation & Detail View Standard — NEVER BREAK THIS

Detail views (categories, tasks, appliances, repairs, vendors, etc.) use **full navigation** — never a center modal or bottom sheet. The pattern depends on platform.

#### Web (width >= 768)

- **Category / entity detail → new page** with its own route (e.g. `/maintenance/hvac`).
- Include a breadcrumb trail at the top: `Home › Maintenance › HVAC`.
- The page has full real estate: task list, status cards, cost estimates, history, photos, contractor info.
- **Right slide-over panel** is acceptable for entity-level navigation
  (e.g. switching between categories quickly). It is NOT a substitute
  for the expandable-row pattern — do not use a slide-over to show
  record-level detail from a list. Use expandable rows for that instead
  (see Expandable Row Standard above). The slide-over animates in from
  the right, overlays a scrim on the list, and includes a
  "View full details →" CTA that pushes to the full page.
- **Center modals are only for**: quick confirmations (delete), single-field edits, and alert dialogs. Never use a center modal for rich detail content.

```typescript
// Web detail page — full route
router.push(`/maintenance/${categoryId}`);

// Web slide-over — side panel with scrim
{ position: 'absolute', top: 0, right: 0, bottom: 0, width: '40%',
  backgroundColor: Colors.card, borderLeftWidth: 1, borderLeftColor: Colors.border }
```

#### Mobile (width < 768)

- **Category / entity detail → new full screen** pushed onto the navigation stack via `router.push(...)`.
- Top header includes a back chevron (`‹ Back`) on the left and the screen title centered.
- The screen has full real estate: task list, status, cost, history, photos.
- **Bottom sheet is only for**: sort/filter controls, quick actions (mark done, reschedule, assign), and confirmations. Never use a bottom sheet for full detail content.

```typescript
// Mobile detail — push new screen
router.push(`/maintenance/${categoryId}`);

// Mobile bottom sheet — quick actions only
// animationType="slide", justifyContent: 'flex-end'
// borderRadius: 16 on top two corners only (borderTopLeftRadius, borderTopRightRadius)
// drag handle: width 32, height 4, borderRadius 2, centered at top
```

#### Progressive disclosure — 3-level drill-down

Follow this pattern for all maintenance content:

1. **Level 1 — Category grid**: icon · name · next due date. Tapping navigates to Level 2.
2. **Level 2 — Task list screen**: task checklist, status summary card, cost estimate, quick
   actions. Tasks in this list follow the Expandable Row Standard — tapping expands inline
   with a preview and an "Open full detail →" link; only navigate directly to Level 3 for
   tasks that require dedicated full-screen real estate (e.g. multi-photo repair logs).
3. **Level 3 — Task detail**: full detail, notes, photos, history, contractor info.

Each level is a separate screen on mobile and a separate page (or slide-over) on web.

#### Pattern reference table

| Interaction | Web | Mobile |
|---|---|---|
| List row detail (preview) | Expandable row inline | Expandable row inline |
| Page layout (web) | Two-column: left = content, right = sidebar | Single column |
| Category / entity detail | New page with breadcrumb | Full screen push |
| Task detail | New page or slide-over | Full screen push |
| Sort / filter | Inline dropdown | Bottom sheet |
| Quick action (mark done, reschedule) | Inline / popover | Bottom sheet |
| Confirm / delete | Center modal | Center modal or alert |
| Single-field edit | Center modal | Center modal |

---

### Center Modal Standard

Center modals are reserved for: **delete confirmations, single-field edits, and alert dialogs only**.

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

---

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

Uses Anthropic Claude API `claude-sonnet-4-6`.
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

Never use a Total row at the bottom of a table body. Instead, display
summary totals as compact badges inline in the section header, directly
next to the table title. This applies to all financial tables.

**Which tables show header badges:**
- Recurring Bills → monthly total + YTD total + all-time total
- Repair & Maintenance → YTD total + all-time total
- Home Inventory → total insured value + total uninsured value
- Vehicles Fuel/MPG → YTD fuel cost + average MPG

**Badge format:**
Render each figure as a small inline badge using `Colors.textSecondary`
background and `Colors.text` foreground — same visual style as the
existing filter pills. Place them immediately after the table title,
before the filter pills and the + Add button. Example header line:

  🔧 Repair & Maintenance   [$700 YTD]  [$2,340 all-time]   All · Repairs · Service   + Add

The badge values must update in real time when the user applies a filter
— e.g. filtering to "Repairs only" updates the YTD badge to show the
repairs-only total, with a label change to "Filtered: $200 of $700 YTD".

**Non-financial tables** (Asset Lifecycle, category item lists,
Vehicles Repairs count, etc.) show an item count badge only
(e.g. "6 items"), not a monetary total.

**Column sorting:** column headers in all tables must support sort on
click (toggle asc/desc). Do not remove this requirement.

### Delete Confirmation

- Every delete action must show a confirmation dialog before proceeding.
- For list/table rows: the dialog must name the specific entry being deleted
  (e.g. *"Delete 'Gas — Natural Gas · $175/mo'?"*). After confirming, show an
  "Entry deleted · Undo" toast for 4 seconds.
- For all other deletes (modals, forms): *"Are you sure you want to delete this?"*
  is sufficient. No Undo toast required.

### Filter

- Always use an **outlined filter icon** (not filled) to trigger filters.
- Filters must render as an **inline dropdown** — never open a new modal or dialog.
