# U-Track Technical Modification Plan

**Status:** For approval — no application code has been changed.  
**Basis:** [Consolidated enhancement plan](./consolidated_enhancement_plan.md), the supplied feedback/report PDFs, the approved clarifications, live-app observations, and inspection of the current repository.

## Recommendation

Implement this as a staged change, with school-scope authorization and metric definitions settled before changing shared APIs or report totals. First close the cross-school access gaps; then make inventory semantics and size handling consistent; repair manual-add/template workflows; update school and uniform presentation; and finally rebuild the Admin report against the supplied eight-page template. Keep the existing API response shapes where possible and migrate consumers deliberately.

The plan below distinguishes:

- **Confirmed:** visible in the current source or reproduced in the live app.
- **Approval/data gate:** needs a product decision or a production-data check before implementation.
- **Proposed:** a code-level approach for approval, not a change already made.

## Current code findings

| Area | Evidence in repository | Consequence for implementation |
|---|---|---|
| Template download | `components/DownloadCSVTemplateModal.tsx` calls `/api/donations/drives/{driveId}/csv-template`, but no matching route exists under `app/api/donations/drives/[id]/`. The live app displayed “Failed to download school template.” | Add and test the missing route; do not treat a UI-only adjustment as a fix. |
| Manual add | `app/update-item-condition/page.tsx` renders `components/ItemDetailsModal.tsx` without its category/event data, selected school, submit handler, or school-change handler. | Restore the full data and submit flow; test the modal through the page, not only in isolation. |
| Size | `components/UploadCSVModal.tsx` falls back to `One Size`; `app/api/donations/drives/upload-csv/route.ts` requires `size_name`; `supabase/functions/csv-processing/index.ts` validates it as a required existing option. `Transaction` and `InventoryBalance` require a `SizeOption` foreign key. | Treat a blank/omitted size as the approved canonical `No Size given` option through upload, manual entry, persistence, and display. Keep literal `One Size` distinct. |
| School scope | `proxy.ts` supplies identity/role headers, but several APIs trust a caller-supplied school ID. Inventory balance/transaction handlers and school-ID routes need explicit ownership checks. `/api/overview/*` routes allow `SchoolStaff` while returning platform-wide results; some school routes accept `all` without an Admin guard. | Centralize trusted actor/school resolution and enforce it in every affected API. Do not rely on client selectors or the current PDF/UI access controls. |
| School list | `app/api/schools/route.ts` returns school rows without the approved active-only/Admin-specific behavior. `School.status` is nullable text. | Confirm the active-status values in production data, then implement one shared active-school rule and an Admin-only “All Schools” option. |
| Category display | `utils/categoryOrder.ts` groups skirt/skort/pinafore and has a shared row order that differs from the approved sequence; `app/api/school/[id]/inventory-by-item/route.ts` has a second hard-coded order. | Keep skirt, skort, and pinafore as distinct item cards; group only in the overview and centralize ordering so API and UI cannot drift. |
| Totals | Inventory and overview handlers aggregate positive balance rows before consistently separating current stock from terminal/waste statuses. `app/api/report/admin/route.ts` also sums positive balances without explicit status/location breakdown. | Define separately named current-stock, all-status snapshot, and transaction-period metrics; update consumers against the correct definition. |
| Admin report | `app/api/report/admin/route.ts` creates a PDF with a limited set of sections and queries. Existing overview endpoints already provide some supporting data, but they need formula/scope verification before reuse. | Reconstruct the report from the supplied template using a typed report-data service, verified metrics, explicit page layout, and section-level tests. |
| Existing tests | Relevant starting points include `__tests__/integration/report-flow.test.ts`, `__tests__/integration/inventory-flow.test.ts`, donation upload route tests, `utils/__tests__/categoryOrder.test.ts`, and auth property tests. | Add focused route, component-flow, data-metric, and report-content tests; the existing PDF test checks response/bytes but not the target sections. |

## Proposed implementation work packages

### 0. Approval and data-definition gate

Before implementation, approve this plan and resolve or explicitly defer the questions in **Decisions still required** below. In parallel, inspect production data without changing it to establish actual `School.status` values, existing `SizeOption` values by size category, legacy fallback usage, and status/storage-location combinations.

**Deliverable:** a reviewed metric/authorization matrix and a migration mapping. No production database changes in this phase.

### 1. Establish trusted school and role boundaries

**Primary paths:** `proxy.ts`, `lib/auth/roles.ts`, `app/api/inventory/balance/route.ts`, `app/api/inventory/transactions/route.ts`, `app/api/schools/route.ts`, `app/api/school/[id]/**`, `app/api/donations/drives/**`, `app/api/analytics/**`, `app/api/overview/**`, and `app/api/report/**`.

**Proposed changes:**

1. Add or extend a server-side request-context helper that resolves the authenticated user, canonical database role, and assigned school from trusted server identity. Treat request query/body school IDs as requested scope only—not proof of authorization.
2. For non-Admin users, derive the effective school from the authenticated user and reject a conflicting requested school ID. Return a consistent forbidden response rather than silently broadening or substituting scope.
3. Make “All Schools” and platform-wide overview/report data Admin-only. On school-specific routes, allow only the assigned school for non-Admins; explicitly reject `all` for them.
4. Apply the same policy to read and write APIs, including inventory transactions, donation-drive CSV upload/approval, analytics, and school reports. Validate that an item type, drive, transaction, and user all belong to the authorized school before writing.
5. Review the `proxy.ts` fallback to `app_metadata` when the database role lookup fails. Prefer a fail-closed result for protected routes; do not let a failed lookup grant a stale role.
6. Verify whether the direct Prisma PostgreSQL connection receives claims required by `prisma/migrations/rls_policies.sql`. Keep route-level authorization regardless; do not treat RLS as protection until the connection behavior is demonstrated.

**Tests:** cross-school read/write attempts, forged school IDs, non-Admin `all`, direct platform overview/report access, inactive/unknown user, and Admin access. Cover the same behaviors at route level, not just helper level.

### 2. Define inventory metrics and preserve ledger/balance consistency

**Primary paths:** `lib/inventory/balance.ts`, `lib/analytics/overview.ts`, `app/api/overview/kpi-totals/route.ts`, `app/api/overview/inventory-by-school/route.ts`, `app/api/overview/inventory-by-category/route.ts`, `app/api/school/[id]/inventory-by-item/route.ts`, `app/api/school/[id]/collection-overview/route.ts`, and affected dashboard/report consumers.

**Proposed changes:**

1. Define a shared status/location metric layer with explicit names and documented inclusion rules:
   - **Current stock:** on-hand items by the approved status/location groups; exclude terminal `Exited`/waste stock where appropriate.
   - **All-status network snapshot:** separate counts for School, PSG, TCC repurposing, and waste/terminal groups as required by the supplied report.
   - **Historical activity:** transaction totals within the selected report period; never infer this from current balances.
2. Keep the report’s all-status snapshot distinct from current-stock KPIs. Do not change an existing endpoint’s meaning without migrating its clients and tests.
3. Reuse shared aggregation logic in overview, school inventory, and report paths. Remove duplicate hard-coded formulas only after contract tests show each consumer still receives the expected fields.
4. Make an inventory transaction and its balance movement one database transaction. `updateInventoryBalance` currently manages its own Prisma transaction, while the transaction row is created separately by its caller; refactor the helper boundary so a ledger write and balance update commit or roll back together.
5. Verify repurposing/product-projection queries use the intended `ForRepurposing` and TCC location data and that donation-drive denominators use the approved school population.

**Tests:** fixture-based metric tests covering every status/location, zero/negative quantities, disposed/waste items, and period boundaries; transaction rollback tests; reconciliation assertions between category/school/status totals and their overall totals.

### 3. Restore manual-add and donation-template workflows

**Primary paths:** `app/update-item-condition/page.tsx`, `components/ItemDetailsModal.tsx`, `components/DownloadCSVTemplateModal.tsx`, new `app/api/donations/drives/[id]/csv-template/route.ts`, `app/api/donations/drives/upload-csv/route.ts`, `components/UploadCSVModal.tsx`, and `supabase/functions/csv-processing/index.ts`.

**Proposed changes:**

1. Wire manual-add data into `ItemDetailsModal`: authorized school, available item types/categories, active donation drives/events, school changes, and a real submit handler. Reuse the existing transaction API/domain validation rather than adding a parallel write path.
2. Implement the missing CSV-template `GET` route. Validate the drive and caller scope, return the correct school/drive template with the columns the importer accepts, and respond explicitly for missing or unauthorized drives. Preserve CSV download headers and filename behavior.
3. Make `size_name` optional at the file boundary. Normalize absent or whitespace-only values to the canonical `No Size given` option in the same way in the API and Edge Function; do not normalize literal `One Size`.
4. Provision a `No Size given` `SizeOption` for every relevant size category before accepting normalized records. Keep the existing non-null foreign keys and backfill only records proven to represent a missing-size fallback.
5. Make import state/errors visible to the uploader. The server currently invokes Edge Function validation in the background, so verify that the UI can retrieve validation results and cannot mistake a failed validation/processing run for a completed import.
6. Keep validation and approval atomic in the Edge Function: transaction and balance rows must both be written, and a failed batch must not be reported as processed. Include a deployment/smoke-test step for the separately deployed Supabase function.

**Tests:** template output/headers and drive authorization; manual-add loading, school/event choices, successful submit, and API errors; CSV size absent/blank/`No Size given`/literal `One Size`/invalid value; Edge Function validation and approval with the same cases; failed processing status surfaced to the UI.

### 4. Update school selection, active-school data, and uniform presentation

**Primary paths:** `app/api/schools/route.ts`, `app/inventory/uniform-overview/page.tsx`, `app/inventory/overview/page.tsx`, `utils/categoryOrder.ts`, `app/api/school/[id]/inventory-by-item/route.ts`, `components/inventory/SchoolCategoryContent.tsx`, and `components/inventory/InventoryItemDetailContent.tsx`.

**Proposed changes:**

1. Use one confirmed active-school predicate for the school selector and relevant participation/report queries. Do not infer “active” from `is_cooperating` unless the data owner confirms those fields are equivalent.
2. Return all active schools to Admin selectors; expose “All Schools” only to Admin. Non-Admin users receive their own authorized school and cannot broaden scope with a URL or API parameter.
3. Make the approved item sequence consistent across overview/API: Tie, Belt, Tie, Others for the final category group as specified in the approved plan. Keep skirt, skort, and pinafore separate item cards; combine them only in the overview presentation.
4. Use the canonical `No Size given` label wherever a size is missing. Preserve literal `(One Size)` where specified and keep it distinct from the missing-size fallback.
5. Update the donation-drive list/sorting and approved text/assets only after the relevant copy and asset choices are confirmed. Avoid hard-coding sample personal data or names from the old report.

**Tests:** active-school filtering, role-specific selector options, category/item ordering, grouping versus card identity, and canonical size display.

### 5. Update dashboards only against approved metrics and visibility

**Primary paths:** `app/analytics/school/page.tsx`, `app/analytics/overview/page.tsx`, `utils/analytics.ts`, `lib/analytics/overview.ts`, and `lib/analytics/collection.ts`.

**Proposed changes:**

1. Use the metric contracts from Work Package 2 so school users see only their school’s authorized metrics and Admin sees network-wide figures.
2. Implement only the approved dashboard cards, date ranges, labels, and school/non-school visibility. Keep unresolved Summary contents and metric definitions behind this approval gate.
3. Surface API failures through the app’s existing user-facing error/loading patterns. The Admin report page currently logs download failures only to the console; show an actionable failure state.

**Tests:** role-specific payloads and visibility; date-range boundary cases; loading, empty, and error states for both dashboards.

### 6. Rebuild the Admin PDF report against the supplied template

**Primary paths:** `app/api/report/admin/route.ts`, `app/analytics/overview/page.tsx`, `lib/analytics/overview.ts`, `lib/analytics/collection.ts`, and verified overview data/query helpers.

**Proposed changes:**

1. Keep `GET /api/report/admin?year=...` as the download contract and Admin-only. Replace the current limited report assembly with a typed report-data service that makes each section’s scope (all-time vs selected year) explicit.
2. Recreate the supplied eight-page report’s sections and hierarchy using live data, including the network snapshot and status groups, school/category breakdowns, trends, repurposing/colour and product projections, cooperation/drive participation, active-drive information, and selected-year activity/sustainability sections as shown in the reference.
3. Reuse existing analytics query logic only after verifying its date range, school population, status/location filters, and denominator against the reference. Prefer shared internal services over server-side HTTP calls from the report route.
4. Use explicit page-break/layout helpers and handle long school/category tables without clipping or overlapping. Keep units, rounding, dates, empty states, and totals consistent across sections.
5. Do not embed the sample report’s personal details. Confirm whether the generated “prepared by” field should use the current Admin’s identity and whether email should be omitted.
6. Extend `__tests__/integration/report-flow.test.ts` from PDF-byte checks to assert key section labels, selected year, Admin authorization, empty-data behavior, and consistent aggregate totals. Add a visual/manual PDF review against the supplied template at representative data volumes.

**Release dependency:** this work depends on approved report metrics, active-school semantics, period/time-zone boundaries, and section visibility.

### 7. Release verification

1. Run focused Vitest tests for each changed work package, then the full test suite and existing lint/build checks.
2. Apply any data migration first to staging; verify the `No Size given` mapping and inventory/ledger reconciliation before production.
3. Deploy the app and Supabase Edge Function as coordinated releases. Smoke-test as Admin and as a school user, including direct URL/API attempts to access another school.
4. Download and inspect the Admin PDF against the supplied template, then test school/user dashboard and inventory flows, CSV template download, upload validation, and manual add.
5. Verify production totals before/after deployment and retain a rollback plan for data migration and Edge Function deployment.

## Decisions still required before the affected work can be finalized

1. **Dashboard:** exact Summary contents, metric definitions, and date ranges.
2. **Visibility:** which dashboard/report sections are Admin-only versus visible to school users.
3. **School activity:** authoritative values/meaning for `School.status` and whether it or `is_cooperating` defines an active school.
4. **Report:** reporting-year boundary/time zone; confirmation of all eight-page section content; whether “prepared by” is shown and whether email is excluded.
5. **Copy/assets:** exact wording and approved image/logo assets for any feedback item whose intended spelling or asset is not explicit in the source materials.
6. **Legacy size data:** which existing `One Size`/blank-equivalent records are true missing-size fallbacks versus genuine one-size inventory. Literal `One Size` must remain unchanged.

## Approval requested

Please approve or amend the proposed work packages and sequencing. In particular, confirm whether to include the security/scope corrections and atomic transaction/balance change as prerequisites to the requested feature work. No application code, database data, or Supabase deployment has been changed as part of preparing this plan.
