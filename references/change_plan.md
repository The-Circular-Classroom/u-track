# U-Track Improvement Plan

## Problem statement

The feedback PDF requests improvements across the landing page, Uniform Tracker, donation drives, dashboard, collaborations, reporting, and inventory administration. The existing application has the core school, item, balance, and transaction models, but display grouping, school scoping, role-specific behaviour, and CSV workflow logic are inconsistent.

The implementation should preserve existing working behaviour, add a canonical inventory calculation layer, and resolve data-isolation bugs before broad visual changes.

## Confirmed decisions

- Schools, school names, and logos will be manageable through a Configuration UI.
- The old report is to be restored with the old PDF layout while retaining current metrics.
- Donation templates will support two detail levels:
  - Basic: quantity required; size column optional.
  - Comprehensive: quantity and size information requested.
- If a user leaves size details blank, the template and inventory will use `No Size given (One Size)`.
- The first implementation pass can use the same approved colour display for Admin and User; nuanced admin colour names may be added later.

## 1. Establish a canonical domain model

### 1.1 Canonical school configuration

- Treat `School` records in Prisma as the source of truth for names and logos.
- Correct existing display names centrally, including `Anglo-Chinese School (Primary)`.
- Add `Anglo-Chinese School (International)` and `Kheng Cheng School`.
- Ensure school configuration supports adding and editing:
  - school name
  - logo
  - cooperating status
  - contact details
  - active/inactive status where appropriate
- Use school IDs for all filtering and school-scoped queries.
- Do not infer school membership from inventory rows or session state.

### 1.2 Canonical item/category configuration

- Define one canonical category mapping and display order shared by all pages and APIs:
  1. Shirt
  2. Skirt/Pinafore/Skorts
  3. Shorts
  4. Pants
  5. Polo Shirt
  6. House Shirt
  7. PE Shirt
  8. PE Shorts
  9. Tie
  10. Belt
  11. Others
- Map existing raw category variants into these groups.
- Remove Gym Shorts and Cap as separate categories.
- Move unknown items into Others only when no better category exists.
- Keep belt and tie as distinct available item types.

### 1.3 Canonical size handling

- Preserve existing alphabetical and numerical size categories.
- Add or resolve a shared `One Size` size option for records without detailed size information.
- Store the display label `No Size given (One Size)` when importing or creating a one-size record without size data.
- Keep size display optional in item detail views.
- Prevent blank, null, or unknown size values from creating duplicate inventory balances.

## 2. Create shared inventory calculations

Create shared server-side helpers for inventory quantities rather than repeating status and location logic in React components.

### 2.1 Current inventory

Current inventory is the sum of positive balances that have not left inventory:

- For School: `GeneralOffice + School`
- For PSG Activities: `ForSale + School`
- For Repurposing: `ForRepurpose + TCC`

Sold, disposed, repurposed, and exited inventory must not count as current inventory.

### 2.2 Historical and collection totals

Separate historical collection metrics from current balances:

- Collection totals include donations collected in the selected period or since the first joining year.
- Period and drive reports use transaction history.
- Collection totals must not be substituted for current inventory totals.

### 2.3 Shared aggregate outputs

One query or service should provide:

- total current pieces
- for-school pieces
- for-PSG pieces
- for-repurposing pieces
- disposed pieces
- repurposed pieces
- totals by category
- totals by item type
- totals by school
- totals by size
- totals by primary colour

Use these outputs for Inventory Overview, Inventory by Items, Uniform Overview, and relevant Dashboard cards.

## 3. Strengthen school and role scoping

### 3.1 Backend enforcement

- Resolve the authenticated role and linked school from `/api/users/me`.
- Enforce SchoolStaff and PSG school scope in API routes.
- Add or strengthen server-side `schoolId` filtering for:
  - inventory balances
  - inventory by item
  - update transactions
  - donation templates
  - donation drives
  - school dashboard analytics
- Return an explicit forbidden response for an out-of-school request.
- Keep `ALL` available only to Admin.
- Stop accepting an arbitrary school ID as the school context for SchoolStaff.

### 3.2 Frontend state

- Remove cross-page state as the source of truth for school selection.
- Use URL state or a controlled selection where navigation should preserve context.
- Keep the authenticated user's school in profile state.
- Fix stale `sessionStorage` values and stale `school-changed` events.
- After switching users or logging out, clear all selected-school state.

## 4. Uniform Tracker landing page

- Update the landing page heading/subtitle copy to match the final requirements.
- Preserve separate admin and regular-user views only where specified.
- Keep the Uniform Tracker cards and role-appropriate navigation consistent.
- Update any spelling errors and explanatory text.

## 5. Uniform Overview

### 5.1 Layout

- Add a bold, consistent page heading and `View the uniforms from your school` subtitle.
- Add a school dropdown showing pilot schools plus `ALL`, with school logos where available.
- Show only item types available to the selected school.
- Add `Current overview as of DD Month YYYY`.
- Group items into four visual rows:
  - formal pieces
  - polo and house shirts
  - PE shirts and PE shorts
  - tie, belt, and Others

### 5.2 Icons and navigation

- Use the approved uniform icon set for all available categories.
- Display house shirts and PE shirts with all school-appropriate colour variations.
- Use the clothes hanger icon for missing or fallback categories if required.
- Remove wrong or extraneous category icons.
- Clicking an item icon must navigate to Inventory by Items with:
  - the selected school
  - the selected category
  - a stable route/title that does not remain labelled as Uniform Overview

### 5.3 School records

- Fix the school display name from the school configuration rather than a hard-coded typo.
- Use the shared school service for Configuration and Uniform Overview.

## 6. Inventory Overview

### 6.1 Layout and copy

- Make `Inventory Overview` bold and visually consistent with `Uniform Overview`.
- Add `Check the overall status of uniforms for use`.
- Retain the school selector; use `All Schools` as the explicit admin aggregate.
- Add `Current inventory as of DD Month YYYY`.
- Place the Total Pieces card above all category cards.
- Add descriptive category icons.

### 6.2 Role differences

- Admin:
  - Total Pieces
  - For School
  - For PSG Activities
  - For Repurposing
- School user:
  - Total Pieces
  - For School
  - For PSG Activities
- Do not display recycling/disposal as current inventory.

### 6.3 Item and colour calculations

- Order totals and item cards as:
  Shirt, Skirt/Pinafore/Skort, Shorts, Pants, Polo Shirt, House Shirt, PE Shirt, PE Shorts, Tie, Belt, Others.
- Aggregate house-shirt and PE-shirt quantities across colours in the overview.
- Split and display individual colours only in Inventory by Items and item detail views.
- Add and verify all approved graphics.

## 7. Inventory by Items

### 7.1 Page structure

- Add `Current inventory by items as of DD Month YYYY`.
- Add:
  `Click on an item to find out more. Note: The display of sizes is optional.`
- Preserve the school selector and support an explicit all-school view for Admin.
- Keep all item cards clickable.

### 7.2 Item order and grouping

- Use the canonical item order.
- Group Skirt, Pinafore, and Skort in the formal-uniform row.
- In Admin view show:
  - Total Pieces
  - For School
  - For PSG Activities
  - For Repurposing
- In User view show:
  - Total Pieces
  - For School
  - For PSG Activities
- Remove For Recycling/Disposal from current item cards.

### 7.3 All Schools behaviour

- Show a neutral aggregate/plain icon for All Schools unless item-specific approved assets can be rendered safely.
- Verify quantities are sums across schools, not a representative school's records.

## 8. Inventory by Item subpage

### 8.1 Content

- Add `View quantities of individual uniform items`.
- Add `Current inventory by item as of DD Month YYYY`.
- Add `Note: The display of sizes is optional`.
- Show school, category, primary colour, size, status, and total pieces.

### 8.2 Colours

- If an item has one primary colour, show that colour.
- If a house shirt or another item has multiple styles/colours, show `Multicolour`.
- Render the individual colour bar below the uniform item.
- Use the approved 10-school colour list as data rather than hard-coded screenshots.

### 8.3 Role differences

- Use the same simple colour names for Admin and User in the first pass.
- Do not add PSP or other role-specific calculations unless they are already part of confirmed requirements.

## 9. Update Inventory

### 9.1 Header and school context

- Make `Update Inventory` bold and consistent with the other tracker headings.
- Add the school name and logo for school users.
- Keep the right-side school dropdown for Admin; for school users, use a read-only context instead of a selector.
- Clarify that the Admin selector controls the displayed school and inventory scope.

### 9.2 Fix item selection

- Rework the `Select Item` modal to use controlled open/close state.
- Load inventory only for the active school scope.
- Fix Add New Pieces and category/item selection.
- Ensure selected items appear in the left-side update panel.
- Ensure closing a modal cannot leave the page or Backdrop frozen.
- Restore normal navigation after all modal interactions.

### 9.3 Manual item entry

- Add quantity.
- Keep size optional.
- Add `No Size given (One Size)` as a size option.
- Prevent invalid quantity, status, location, or school combinations.
- Validate that the source balance has enough quantity before creating transactions.
- Use atomic transactions for item changes.

### 9.4 Summary panel

The Summary panel will show:

- number and quantity of selected items
- source status and destination status
- source location and destination location
- school
- resulting remaining quantity per selected balance
- submitted/failed state

The panel should not claim a change was successful until all transactions are persisted.

### 9.5 CSV and donation templates

- Provide `Basic` and `Comprehensive` template options.
- Basic template:
  - quantity column required
  - size column optional
- Comprehensive template:
  - quantity and detailed size fields
  - optional size fields remain accepted
- If size is blank in either template, normalize it to `No Size given (One Size)`.
- Add clear template instructions explaining this fallback.
- Generate templates from the selected school and selected donation drive.
- Add separate download errors for school and TCC locations.
- Fix Staff St Patrick’s download resolution.
- Use server-side school and drive validation rather than modal-only checks.

## 10. Donation Drives

- Add the logged-in school logo before the school name in the User view.
- Add a working school filter in the Admin view.
- Fix DataGrid/sort/filter field definitions for school and drive status.
- Make `Donation Drives` bold.
- Add `Donation drives as of DD Month YYYY`.
- Add:
  `Resources and info materials to organise and manage donation drives`
- Use canonical school names and logos.
- Verify template download and drive selection for staff and Admin.

## 11. Collaborations

- Add `Coming soon!` in the User view.
- Hide or leave the existing Admin implementation unchanged for this pass.
- Keep the module accessible where role permissions already allow it.

## 12. School Dashboard

### 12.1 Header and top metrics

- Change `Go to Inventory` to `Go to Uniform Tracker`.
- Add `Collection Overview` and place `Since joining the programme in YYYY` below it.
- Use the first applicable donation-drive year in place of a hard-coded current year.
- Move Total Pieces Collected above For School and PSG categories.
- Use approved icons:
  - For School: school logo or Admin link icon
  - For PSG Activities: link icon
  - For Repurposing: link icon
  - For Recycling/Disposing: link icon
- Keep one consistent header style across Dashboard sections.

### 12.2 Collection Overview by Item

- Replace or relabel the existing item overview as `Collection Overview by Item (since YYYY)`.
- Use historical donation/transaction data.
- Preserve the same item order and grouping as Inventory by Items.

### 12.3 Current Inventory by Item

- Add `Current Inventory by Item (As of DD Month YYYY)`.
- Use current positive balances only.
- Exclude exited/disposed inventory.

### 12.4 Collection Overview by Period/Drive

- Add a school/period/drive selector.
- Label the section `Collection Overview by Period` or `Collection Overview by Drive`.
- Include:
  - For School
  - For PSG Activities
  - For Repurposing
  - For Recycling/Disposing
  - Diverted Weight
- Use consistent icons and a diverted-weight graphic.

### 12.5 Sustainability Metrics

- Remove the redundant donation trends and other unsupported dashboard sections.
- Retain only Sustainability Metrics.
- Add subtitle:
  `Pre-loved uniforms re-used or repurposed and diverted from waste`
- Categories:
  - Re-used = uniforms for School plus uniforms for PSG Activities
  - Repurposed = TCC repurposing quantity
  - Disposed = disposed quantity
  - Total waste diverted = re-used + repurposed
- Clearly distinguish these values from total collected and current inventory.

### 12.6 Retain existing sections

- Keep the donation volume chart and remove its trailing dot, if that chart remains in scope.
- Keep the Donation Drives and Collaborations summary for Admin only.

## 13. Reporting

- Restore the old PDF report layout.
- Keep current, verified metrics in the restored layout.
- Expose the report in the existing Admin/role-appropriate location.
- Prevent report generation from exposing another school's data.
- Add tests for school reports and Admin aggregate reports.

## 14. Bug-fix verification matrix

Add targeted tests for:

1. St Patrick's staff sees only St Patrick's data.
2. Victoria School data is never used as the fallback for another school.
3. Admin All Schools returns aggregate data.
4. Category order and category grouping are identical across pages.
5. Unavailable items do not appear for a school.
6. Uniform icon navigation preserves school and category.
7. Selecting an inventory item places it in the left update panel.
8. Opening and closing Update Inventory modals leaves navigation usable.
9. A staff account cannot update another school.
10. Missing size normalizes to `No Size given (One Size)`.
11. Basic template imports with quantity and blank size.
12. Comprehensive template imports detailed or missing size values.
13. Disposed inventory is excluded from current totals.
14. Repurposed inventory is not counted as current inventory.
15. Dashboard collection totals reconcile with donations and historical transactions.
16. Dashboard current inventory totals reconcile with Inventory Overview.

## 15. Implementation sequence

### Phase A: Data and query correctness

- canonical school/item/category/size configuration
- server-side school scoping
- shared inventory and historical calculation services
- one-size normalization
- API tests and balance reconciliation

### Phase B: Update and CSV workflows

- Update Inventory modal and state fixes
- atomic transaction submission
- basic/comprehensive CSV templates
- size fallback import
- Staff and Admin download verification

### Phase C: Uniform Tracker pages

- Uniform Overview
- Inventory Overview
- Inventory by Items
- item subpage
- icons and all-school behaviour

### Phase D: Dashboard and supporting modules

- Dashboard metric rework
- Collection vs current inventory separation
- sustainability calculations
- Donation Drives fixes
- Collaboration user state

### Phase E: Reporting and final regression

- restore old report layout
- visual QA
- role/school security tests
- regression suite
- build and production validation

## 16. Acceptance criteria

- The school name shown for Anglo-Chinese School (Primary) is correct.
- Anglo-Chinese School (International) and Kheng Cheng School can be configured and used.
- All Inventory views use the confirmed item order and category grouping.
- School users never receive inventory or analytics for another school.
- Current inventory is driven by positive balances and never includes exited or disposed items.
- The Dashboard clearly separates collected, current, repurposed, disposed, and diverted quantities.
- Update Inventory can select, preview, and persist item changes without freezing navigation.
- Both CSV template types support quantity-only entry and normalize missing sizes.
- Donation drive filters and template downloads work for Staff and Admin.
- The old report layout is restored with current metrics.
- The application passes the targeted bug matrix and a production build.
