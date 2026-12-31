# U-Track Feedback Review & Edit Plan

> [!WARNING]
> **Live browser review blocked (`/browser`):** The `browser` subagent could not open `https://utrack.circularclassroom.org/` because the `chrome_devtools` MCP server is not available in this session. All findings below are grounded in the **36-page PDF** and the **current repository (`HEAD = efc7a3c`)**. Some PDF screenshots appear to be from an older deployment than `HEAD` (noted explicitly below).

---

## Executive Summary

- **5 confirmed root-cause bugs** (including 1 cross-school data exposure security bug and 1 missing API route causing 404s) explain nearly every technical issue reported in the PDF.
- **Several PDF items are already partially or fully implemented in `HEAD`** (likely committed in `5e017d8` / `bdd424a` / `3c9a97d` after the PDF screenshots were taken, or not yet deployed to production).
- **No earlier PDF report template exists in git history** — the template in PDF p.36 matches the current `pdfkit` generator in `app/api/report/school/[id]/route.ts`, which has a column-overlap rendering bug.
- **10+ ambiguities, conflicting specs, or missing external assets** should be clarified before starting edits (listed at the end).

---

## Section-by-Section Findings & Planned Edits

### 1. Landing Page (PDF p. 2)
- **Typo in [page.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/page.tsx#L49-L54):**
  - Current: `'Data and Insights to explore your school\'s uniform collection, reuse and impact'`
  - Change: `'Insights'` → `'insights'`.
- **Cross-check (role mismatch):** `app/page.tsx` shows the `Collaborations & Products` card to `PSG`, while [Header.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/Header.tsx#L183-L185) hides it for `PSG` and [proxy.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/proxy.ts#L168-L178) redirects `PsgVolunteer` away from `/analytics` to `/donation-drives`.

---

### 2.1 Uniform Tracker Landing Page (PDF p. 3–4)
- **Current state ([inventory/page.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/inventory/page.tsx)):** Renders the same 4 cards (`Uniform Overview`, `Inventory Overview`, `Inventory by Items`, `Update Inventory`) for Admin and regular Users.
- **Planned edit:** Update card headers/explanatory copy once finalized (see Open Questions #1 — PDF p.4 notes they need updating without providing replacement text).

---

### 2.2 Uniform Overview (PDF p. 5–7)
| Feedback item | Root cause / current code | Planned edit |
|---|---|---|
| `Anglo-chinese` typo | `toTitleCase()` in [uniform-overview/page.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/inventory/uniform-overview/page.tsx#L29-L35) uses `/\w\S*/g`, lowercasing everything after a hyphen (`Anglo-Chinese` → `Anglo-chinese`). | Stop lowercasing DB school names (display `schoolName` directly, or use a proper acronym-safe formatter if DB values are ALL CAPS). |
| Add/edit schools (`ACS (International)`, `Kheng Cheng School`) | [schools/route.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/api/schools/route.ts) only implements `GET`. There is **no** admin UI or `POST`/`PATCH`/`DELETE` endpoint for schools. [itemtype-preset/page.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/configuration/itemtype-preset/page.tsx) sorts by `createdDate` desc with no school filter, so page 1 shows only the 10 newest presets (Zhenghua School). | Add school management UI (e.g., `/configuration/schools` or `/schools`) + `POST`/`PATCH` API endpoints (Admin-only), plus a school filter on Item Type Preset and fix the `valueGetter` typo (` : ''}`) at [itemtype-preset/page.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/configuration/itemtype-preset/page.tsx#L70). |
| 4-row layout & remove extra categories (`Cap` → `Others`) | [categoryOrder.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/utils/categoryOrder.ts#L22-L41) keeps `cap` as its own category and puts `tie`/`belt`/`cap` on row 3 and `others` on row 4. | Update `CATEGORY_ORDER`, `CATEGORY_ROWS`, and `groupCategoryName()` to the 4 confirmed rows: (1) formal pieces (`uniform_shirt`, `uniform_skirt_group`, `uniform_shorts`, `uniform_pants`), (2) `polo_shirt`, `house_shirt`, (3) `pe_shirt`, `pe_shorts`, (4) `tie`, `belt`, `others` (fold `cap` into `others`). Confirm `Tie`/`Belt` order (see Open Question #3). |
| Clothes hanger icon for `Others` & missing graphics | `public/images/{Tie,Belt,Cap,Others}.png` already exist (added in `bdd424a`) and [uniformImageUrl.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/lib/inventory/uniformImageUrl.ts#L81-L89) maps them. However, `Placeholder()` in [UniformOverviewCard.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/UniformOverviewCard.tsx#L22-L32) uses a price-tag SVG, and `uniformImageUrl.ts` maps `House Shirt` → `uniform_shirt` and `Orange`/`Pink`/`Gold`/`Silver` → `null`. | Verify the Drive graphics match `public/images/*.png` and update `Placeholder()` to a hanger icon; fix missing colour/House Shirt mappings if assets exist. |
| Hide unavailable items per school | Already filtered by `card.totalQuantity > 0` at [uniform-overview/page.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/inventory/uniform-overview/page.tsx#L295). | Keep; verify zero-qty items across Admin vs User totals. |
| Add `Current overview as of DD Month YYYY` | Not rendered on page. | Render formatted date (`day: 'numeric', month: 'long', year: 'numeric'`). |
| Bug: clicking icon leaves header as `Uniform Overview` | `handleCardClick()` toggles internal `viewLevel` state instead of routing to `/inventory/items/school/...`. | Route card clicks to `/inventory/items/school/[category]` (or single-color subpage) so tab highlight and page header update (confirm target page — Open Question #4). |
| Additional bug found in code | `fetchBalances` at [uniform-overview/page.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/inventory/uniform-overview/page.tsx#L245) has `[]` deps while reading `isAdmin` (starts `false` on mount before role resolves). Search input (line 496) is also hidden for non-admins. | Wait for `role !== 'UNKNOWN'` before fetching (include `isAdmin` in deps); confirm whether `Search Uniforms` should show for non-admins too. |

---

### 2.3 Inventory Overview (PDF p. 8–11)
- **Files:** [inventory/overview/page.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/inventory/overview/page.tsx), [collection-overview/route.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/api/school/[id]/collection-overview/route.ts), [inventory-by-item/route.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/api/school/[id]/inventory-by-item/route.ts).
- **Planned edits:**
  - **Fix `Anglo-chinese` typo:** Replace `toTitleCase()` on lines 35–41, 342, 369.
  - **Bold header:** `Typography variant="h4" fontWeight={700}` is already set on line 309; verify live styling / font weight override once browser is connected.
  - **Date text:** Line 375 uses `uppercase` class and `month: 'short'` (`28 DEC 2026`). Change to normal-case `Current inventory overview as of DD Month YYYY.` (full month name).
  - **Layout:** Move `Total Pieces Available` card (lines 380–393) **above** the category cards (`For School`, `For PSG Activities`, and Admin-only `For Repurposing`), instead of on the left inside the same grid row.
  - **Icons:** Replace the green dot for `For School` (lines 410–415) with the agreed icon (Drive/icon links missing in PDF — see Open Question #2). Keep `Graphic - PSG and User.jpg` and `Logo-Symbol-green-stem.png` or swap once links are supplied.
  - **Uniform thumbnails & grouping in `Inventory by Item`:** `StackedBar` (lines 516–581) currently shows text only with no thumbnail image. Add uniform thumbnails; align grouping/order with confirmed order (fold `Cap` into `Others`, group `Skirt/Pinafore/Skort` — see Open Question #3). Note [inventory-by-item/route.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/api/school/[id]/inventory-by-item/route.ts#L10-L14) has a separate hardcoded `CATEGORY_ORDER` that conflicts with `utils/categoryOrder.ts` — unify on one shared constant.
  - **Data clarification (`Disposed` / `Available NOW`):**
    - `collection-overview/route.ts` reads `prisma.inventoryBalance` (current on-hand stock) and includes `Disposed`/`Exited` in `totalPieces`, `totalWeightKg`, and `percentages`, while `inventory/overview/page.tsx` computes `available` summing only `coreConfig` (excludes `waste`). Verify that `kgFor()` uses accurate per-category weight rather than dividing by `o.totalPieces` (which includes `waste`).
    - Percentages are **already omitted** on Inventory Overview (matches LN2).
    - `For Repurposing` is **already Admin-only** (matches LN1).
    - For House/PE shirts, `itemRows` (lines 254–283) already aggregates across colours per category on Inventory Overview.

---

### 2.4 Inventory by Items (PDF p. 12–15)
- **Files:** [SchoolCategoryContent.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/inventory/SchoolCategoryContent.tsx), [ItemTypeCard.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/ItemTypeCard.tsx).
- **Why spelling differed from Uniform Overview:** `SchoolCategoryContent.tsx` does **not** call `toTitleCase()`, proving both pages read the same DB string.
- **Already implemented in `HEAD`:** `ItemTypeCard.tsx` no longer shows `For Recycling/Disposal` (matches LN3 — older screenshot in PDF p.13 still showed it).
- **Planned edits:**
  - Render `currentDate` (computed on [SchoolCategoryContent.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/inventory/SchoolCategoryContent.tsx#L217) but **never displayed**) as `Current inventory by items as of DD Month YYYY.` (full month name).
  - Add helper note: `Click on an item to find out more. Note: The display of sizes is optional.`
  - Add `isAdmin` to `fetchItemTypes` `useCallback` dependencies (line 192).
  - Apply confirmed card order/grouping and `All Schools` icon policy once clarified (Open Questions #3 and #5).

---

### 2.5 Inventory by Item – Subpage (PDF p. 16–18)
- **Files:** [SchoolColorContent.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/inventory/SchoolColorContent.tsx), [SchoolCategoryContent.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/inventory/SchoolCategoryContent.tsx), [InventoryOverviewCard.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/InventoryOverviewCard.tsx), [colourDisplayName.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/utils/colourDisplayName.ts).
- **Planned edits:**
  - Add missing subheader `View quantities of individual uniform items` on [SchoolColorContent.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/inventory/SchoolColorContent.tsx#L103-L111) (and colour-picker view `SchoolCategoryContent.tsx`).
  - Update date text on line 108 from `Current Inventory as of DD Mon YYYY` to `Current inventory by item as of DD Month YYYY`.
  - Add note: `Note: The display of sizes is optional.`
- **Already implemented in `HEAD`:**
  - [colourDisplayName.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/utils/colourDisplayName.ts) already maps nuanced Admin colours (`Medium Red`, `Light Blue`, etc.) to simple User colours (`Red`, `Blue`, etc.).
  - [InventoryOverviewCard.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/InventoryOverviewCard.tsx#L42-L47) already shows `Multicolour` + a 2-colour bar **when an item has a `secondaryColour`**. However, items stored as separate primary-colour `ItemType` rows (like `House Shirt` Red/Blue/Green/Yellow) are shown as separate `ColorCard`s instead of a single `Multicolour` card (see Open Question #6).

---

### 2.6 Update Inventory (PDF p. 19–25) — Critical Bugs
1. **Selected items hidden on left panel, visible in Summary (PDF p. 20):**
   - Root cause: In [update-item-condition/page.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/update-item-condition/page.tsx#L59-L62), `displayedSelectedItems` filters `selectedItems` by `pageFilterSchool` (top-right dropdown), whereas `Summary` (lines 895–914) renders unfiltered `selectedItems`.
   - Fix: Either filter both panels consistently, warn/clear on school mismatch, or remove/relocate `pageFilterSchool` (confirm intended purpose — Open Question #7).
2. **`Add New Pieces` modal cannot select Item Category (PDF p. 21):**
   - Root cause: [update-item-condition/page.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/update-item-condition/page.tsx#L1265-L1270) mounts `<ItemDetailsModal />` **without** `psgItems`, `donationDrives`, `onSubmit`, `selectedSchool`, or `onSchoolChange`! (`<UploadCSVModal />` at lines 1271–1274 also omits `selectedSchool`.)
   - Fix: Fetch item-type presets & donation drives for the chosen school (or user's school), pass all required props and a working `onSubmit` handler calling `POST /api/inventory/transactions` (or `POST /api/donation-drive/donate`), and refresh inventory after submit.
3. **Cross-school data leak: St Patrick's sees Victoria School uniforms (PDF p. 22 — Security/Auth bug):**
   - Root cause: [update-item-condition/page.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/update-item-condition/page.tsx#L112) fetches `/api/inventory/balance` without `?schoolId=`, AND [balance/route.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/api/inventory/balance/route.ts#L21-L35) does **not** enforce caller school scoping server-side — any `PsgVolunteer`/`SchoolStaff` can read all schools' inventory.
   - Fix: Enforce `schoolId` from the authenticated user's DB record on the server for non-Admin roles (and also pass `?schoolId=${schoolId}` from the client). Audit `GET /api/school/[id]/*` and `GET /api/inventory/transactions` for the same school-scoping gap.
4. **Download Donation Template always fails (PDF p. 23):**
   - Root cause: [DownloadCSVTemplateModal.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/DownloadCSVTemplateModal.tsx#L249) calls `GET /api/donations/drives/${driveId}/csv-template?location=${loc}`, which **does not exist** anywhere in `app/api/` (returns 404).
   - Fix: Implement `app/api/donations/drives/[id]/csv-template/route.ts` generating the `.xlsx` matrix workbook expected by [UploadCSVModal.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/UploadCSVModal.tsx) (`Donations` + `fixed values` sheets, filtered by `location=school|tcc`, scoped to caller's school for non-admins), and support optional size / `"No Size given"`.
5. **Menu frozen on `/update-item-condition` (PDF p. 25):**
   - Guard [DownloadCSVTemplateModal.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/DownloadCSVTemplateModal.tsx#L326) with `if (!isOpen) return null;` so no closed MUI `<Backdrop>` stays mounted in the DOM. Re-verify live once `/browser` is connected (check for console errors / runtime stalls that cannot be reproduced statically).
6. **Optional sizes / `"No Size given"` vs `"One Size"` inconsistency (PDF p. 19):**
   - [ItemDetailsModal.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/ItemDetailsModal.tsx#L461) already labels `Size (optional)` and defaults to `'No Size given'`.
   - **Conflict:** [UploadCSVModal.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/components/UploadCSVModal.tsx#L221) and [upload-csv/route.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/api/donations/drives/upload-csv/route.ts#L207) default to `'One Size'`, and [validator.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/lib/csv/validator.ts#L183-L195) rejects any `size_name` that lacks a matching `SizeOption` row in the DB.
   - Fix: Standardize on one canonical value (confirm `"No Size given"` vs `"One Size"` — Open Question #8) across DB `SizeOption` records, template generator, CSV/Excel parser, validator, and manual-add modal.
7. **Other polish on Update Inventory:**
   - Show school name + logo for non-admin users in the page header.
   - Fix missing/broken icons in Select Item modal (tied to `uniformImageUrl.ts` missing colour mappings).
   - Bold header `fontWeight={700}` already present; verify live.
   - Improve Summary section clarity / empty-state description.

---

### 3. Donation Drives (PDF p. 26)
- **File:** [donation-drives/page.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/donation-drives/page.tsx).
- **Planned edits:**
  - **Fix sorting & filtering on `School` column:** Lines 94–112 lack a `valueGetter` (`row.school` is an object `{ id, schoolName }`), breaking DataGrid sort/filter. Add `valueGetter: (_value, row) => row.school?.schoolName || ''`.
  - **User view logo:** Render school logo beside `schoolTitle` (lines 715–722), resolving via `resolveSchoolLogoUrl()`.
  - **Date line:** Add `Donation drives as of DD Month YYYY`.
  - **Description:** Update line 725 subtitle to `Resources and info materials to organise and manage donation drives` (optionally keeping drive count in a small badge/caption).
  - **Header bolding:** `fontWeight={700}` is already set on line 711; verify live.

---

### 4. Collaborations (PDF p. 27)
- **File:** [analytics/configuration/page.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/analytics/configuration/page.tsx#L831-L833).
- **Root cause:** Line 832 returns `null` (blank page) when `role !== 'TCC_ADMIN'`.
- **Planned edits:**
  - For non-admin users, render a clean card/message displaying `Coming soon!` instead of `null`.
  - Leave Admin view unchanged.
  - Also decide whether `PSG` should be allowed to see this page (currently blocked by `proxy.ts:171` even though `app/page.tsx` shows the card — Open Question #9).

---

### 5. School Dashboard (PDF p. 28–36)
- **File:** [analytics/school/page.tsx](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/analytics/school/page.tsx).
- **Planned edits:**
  - Button label (line 742): `Go to Inventory` → `Go to Uniform Tracker`.
  - **Collection overview (lines 808–847):**
    - Move `Total pieces collected` above the 4 category cards (`For School`, `For PSG Activities`, `For Repurposing`, `For Recycling/Disposing`).
    - Add `Since joining the programme in YYYY` (derived from the school's earliest donation drive year).
    - Match section header typography to `SectionCard` (`h6`, bold, `#111827`).
    - Add category icons once icon URLs/assets are confirmed (Open Question #2).
  - **Inventory by items section (lines 906–964):**
    - Split/rename into `Collection Overview by Item (since YYYY)` AND `Current Inventory by Item (As of DD Month YYYY)` (confirm year rule and data source — Open Question #10).
  - **Period activity (lines 967–984):**
    - Update heading to `Collection Overview by Period` (and add optional Drive selector if confirmed).
    - Align card labels: `For School`, `For PSG Activities`, `For Repurpose`, `For Recycling/Disposing`, `Diverted Weight`.
    - Add matching icons + Diverted Weight graphic (missing link in PDF — Open Question #2).
  - **Charts (lines 986–1099):**
    - Remove `Donation trends`, `Status breakdown`, and `Donation breakdown`.
    - Update `Sustainability` subtitle to `Pre-loved uniforms re-used or repurposed and diverted from waste` and categories to `Re-used (by school or PSG)` (`sold + school`), `Repurposed` (TCC), `Disposed`, plus total below: `Total waste diverted`. (Confirm pieces vs kg and whether to keep the bar chart — Open Question #11.)
    - `Donation volume by drive` (line 1084): remove trailing period from `"Total items donated per drive."`.
  - **Visibility of sections (p. 35):** Currently `Period activity`, charts, `Donation drives`, `Collaborations`, and `Products created` are all inside `{isAdmin && (...)}` at line 967. Confirm exact Admin vs User visibility (Open Question #12).
- **Report PDF template (PDF p. 36):**
  - Files: [report/school/[id]/route.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/api/report/school/[id]/route.ts), [report/admin/route.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/api/report/admin/route.ts), [reports/route.ts](file:///c:/Users/WDAGUtilityAccount/Documents/u-track/app/api/reports/route.ts).
  - Git history (`e8bad61`, `c5f4541`, `364b86b`, `f35fbde`) confirms there is **no other/older report template** — the screenshot on PDF p.36 is the exact current `pdfkit` template.
  - Known bug in the `pdfkit` table generator (lines 473–478): `doc.text(..., { continued: true })` with explicit `x` offsets causes overlapping text in `Yearly Donation Trends` (visible on PDF p.36). Should fix table column positioning using fixed `x`/`y` coordinates without `continued: true`.

---

## Recommended Implementation Phases

1. **Phase 1 — Critical Bugs & Security**
   - Server-side + client-side school scoping in `/api/inventory/balance` (and audit sibling endpoints).
   - Fix `Update Inventory`: wire `ItemDetailsModal` + `UploadCSVModal` props & submit handler; align left panel and Summary filtering; add `if (!isOpen) return null` in `DownloadCSVTemplateModal`.
   - Implement missing `GET /api/donations/drives/[id]/csv-template` route.
   - Fix `Donation Drives` `School` column `valueGetter`.
   - Fix `Collaborations` blank page (`Coming soon!` for non-admins).
   - Fix `pdfkit` table overlap bug in report routes.
2. **Phase 2 — Data & Consistency Fixes**
   - Remove `toTitleCase()` mangling of `Anglo-Chinese` across Uniform Overview and Inventory Overview.
   - Unify `CATEGORY_ORDER` / `CATEGORY_ROWS` across `utils/categoryOrder.ts` and `app/api/school/[id]/inventory-by-item/route.ts`.
   - Fix `fetchBalances` / `fetchItemTypes` React hook dependencies (`isAdmin`).
   - Standardize `"No Size given"` vs `"One Size"` across CSV template, upload, validator, and DB.
   - Add Admin School CRUD (API + `/configuration/schools` UI) + school filter on Item Type Preset (fixing `valueGetter` typo).
3. **Phase 3 — Layout, Copy, Dates & Icons**
   - Landing page `insights` casing; `Uniform Tracker` copy; `Go to Uniform Tracker` button; `Donation drives` subtitle & user school logo; `DD Month YYYY` date strings across all pages; required notes/subheaders.
   - `Uniform Overview` card click navigation + hanger placeholder + missing graphics.
   - `Inventory Overview` layout (`Total Pieces Available` on top) + item thumbnails + icons.
   - `School Dashboard` layout reorder, chart removals, `Sustainability` rewrite, `Period` / `By Drive` selector, trailing period removal.

---

## Open Questions / Unclear Items to Confirm Before Editing

1. **Uniform Tracker landing page copy (PDF p. 4):** What are the exact updated header text (`Update Inventory`) and explanatory notes for each of the 4 cards?
2. **Missing icon & asset links (PDF p. 7, 11, 18, 28, 30):** Several `Link` references in the PDF (`For School`, `For PSG Activities`, `For Repurposing`, `For Recycling/Disposing`, `Diverted Weight`) had no embedded URLs, and I cannot access Google Drive from this environment. Please provide or drop the files into `public/images/` (and confirm whether the existing `public/images/{Tie,Belt,Cap,Others}.png` already match the Drive folder from p. 7 & 11).
3. **Conflicting category order & `Skort`/`Pinafore`/`Cap` rules:**
   - PDF p. 7 merges `Skirt/Pinafore/Skorts` into 1 category and folds `Cap` into `Others`, with row 4 as `Tie, Belt, Others`.
   - PDF p. 11 orders `Belt, Tie, Others` (`Belt` before `Tie`).
   - PDF p. 13–15 lists `SKORT`, `PINAFORE`, and `Cap` separately.
   - Which single canonical order and grouping should apply across **all** pages (2.2, 2.3, 2.4, and Dashboard)?
4. **Uniform Overview card click destination (PDF p. 7):** "Inventory by Icons" — do you mean navigating to **Inventory by Items** (`/inventory/items/school/[category]`)?
5. **`All Schools` icon policy (PDF p. 13):** Should `All Schools` show a generic white icon per uniform type, a neutral placeholder, or keep the first available school's graphic?
6. **Multicolour items & colour naming (PDF p. 18):**
   - For items stored as separate primary-colour rows (e.g., `House Shirt` Red/Blue/Green/Yellow), should they stay separate on the colour picker screen or be combined into one `Multicolour` view with a colour bar?
   - `utils/colourDisplayName.ts` already shows nuanced names for Admin and simple names for Users — keep this behavior? Also please share an exported copy/CSV of the 10-school colour sheet if you want exact hex codes updated.
7. **`Update Inventory` school dropdown & Summary section (PDF p. 19–20):** Should the top-right dropdown be removed or filter **both** the left list and the Summary panel? (Note: the Summary panel currently lists each selected item, its before→after status transition, remaining qty, location, and remark.)
8. **`"No Size given"` vs `"One Size"` (PDF p. 19):** Which exact string should be stored in the DB `SizeOption` table and shown in templates/UI? (Note: `UploadCSVModal` and `upload-csv` currently use `"One Size"`, while `ItemDetailsModal` uses `"No Size given"`.)
9. **`PSG` access to Collaborations (PDF p. 27):** Should `PSG` volunteers see the `Coming soon!` Collaborations page too (requires updating `Header.tsx` and `proxy.ts`), or hide the `Collaborations & Products` card from `PSG` on `app/page.tsx`?
10. **Dashboard item overview dates & data (PDF p. 29–30):** Should `Collection Overview by Item` say `(since 2026)` hardcoded or dynamically `(since YYYY)` using the school's first donation drive year (matching line 1 of p. 29)? And should `Collection Overview` use **current on-hand inventory** (matching Inventory Overview, per p. 11) or **all-time cumulative donations** (donation transactions)?
11. **Dashboard Sustainability card (PDF p. 31–32):** Should `Re-used (by school or PSG)`, `Repurposed`, `Disposed`, and `Total waste diverted` be displayed in **kg**, **pieces**, or **both**? Should the bottom bar chart be kept or removed?
12. **Admin-only Dashboard sections (PDF p. 35):** Should `Donation drives` stay Admin-only alongside `Collaborations` and `Products created`, or remain visible to School Users? (And confirm `Period activity` + `Sustainability` visibility for School Users.)
13. **Report PDF template (PDF p. 36):** The screenshot in PDF p. 36 matches the only template in the repository — were you expecting a different older template (perhaps from a separate branch/repo), or just wanting the overlapping `Yearly Donation Trends` table fixed?
