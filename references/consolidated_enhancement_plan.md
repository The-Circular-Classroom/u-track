# U-Track Consolidated Enhancement Plan

**Status:** Draft for implementation approval; stakeholder decisions incorporated, remaining questions listed below  
**Source of truth:** *Final Feedback – Bugs and Other Changes needed for functionality* (36-page PDF, 28 Dec 2026)  
**Purpose:** Reconcile `change_plan.md` and `edit_plan.md` into one implementation-ready scope without treating unresolved assumptions as approved requirements.

## Live application comparison

**Checked:** 31 Dec 2026, in the authenticated browser session for Hansen Lim. The visible all-school selectors and Configuration area suggest an Admin-like view, but the account role was not independently verified. These are UI observations only; they do not establish API behavior or data isolation.

### Confirmed present or working in this session

- The Uniform Tracker landing page has four navigation cards. The exact spelling correction on the main landing page remains ambiguous; no unsupported capitalization change should be made.
- Inventory Overview displays “Current Inventory as of 31 Dec 2026,” places Total Pieces Available above its category summaries, and shows Admin-like categories for Total Pieces, For School, For PSG Activities, and For Repurposing. The observed All-Schools total reconciles: 16,609 = 2,876 + 12,008 + 1,725.
- Clicking a Uniform Shirt item from Inventory by Items opened its detail page. Selecting an existing item in Update Inventory added it to the update list and Summary. The reported selection failure was **not reproduced** in this session.
- Donation Drives exposes an All Schools selector and school column. Its page had 20 drives. Clicking a Uniform Tracker item card opened the item detail route.
- Collaborations opens Configuration with Products, Product Types, and Styles management. This is consistent with leaving the Admin-facing configuration view unchanged for this scope.

### Visible gaps or inconsistencies

- Uniform Overview lacks the requested current-overview date, uses inconsistent school-name capitalization, and groups items differently from the PDF. Cap is separate; Others currently includes Gym Shorts, Other Shirts, and Others.
- Inventory by Items lacks the requested date and size-display note; its visible order differs from the PDF. House Shirt colour labels include nuanced names and “+1.” Item detail has a current-inventory date but lacks the requested subtitle and size-display note, and displays “One Size.”
- The Admin-like Dashboard still says “Go to Inventory”; “Since joining the programme in YYYY” is absent. It shows one “Inventory by items” section rather than separate collection and current-inventory views. Sustainability uses a different subtitle and categories from the PDF. Donation volume by drive already has no trailing period.
- Donation Drives lacks the requested date line and exact descriptive sentence. The displayed school name `St Patrick'S School` has inconsistent capitalization.
- The Update Inventory manual-add flow displayed “No events for this school” and disabled Donation Event selection for both Anglo-Chinese School (Primary) and St Patrick’s School; item category was not selectable. The form says “Size (optional)” and defaults to “No Size given,” while item detail displays “One Size.”

### Reproduced failure

- In Download Donation Template, selecting Anglo-Chinese School (Primary) and its listed ACS Primary Term 1 Drive 2025 enabled the School template download. Clicking **Download Excel** displayed **“Failed to download school template.”** This is a confirmed failure in the tested Admin-like session and should be prioritized for investigation. No record was submitted or changed.

### Not verified in the live session

- School-user presentation, actual account role, API-level access controls, and cross-school read/write isolation.
- Whether the Donation Drives school filter and sortable columns behave correctly; only their presence was observed.
- Successful template download, upload behavior, and whether the current generated report matches the confirmed template target.
- The User-facing Collaborations “Coming soon!” display.

The browser also logged React minified error `#418` on several route loads and resource 404s, including during the attempted template download. These are diagnostics to investigate, not established root causes for the observed failures.

## 1. Validation summary

Both plans cover most of the PDF. `change_plan.md` is stronger on shared data rules, page consistency, acceptance criteria, and sequencing. `edit_plan.md` is stronger on mapping feedback to suspected implementation points and identifying reported technical failures. Its code-level root causes and “already implemented” claims are not established by the PDF; verify them against the current application before implementation.

The following validated findings and stakeholder decisions update the two drafts:

| Topic | Validation against the PDF | Consolidated treatment |
|---|---|---|
| Landing-page correction (p. 2) | The PDF explicitly says the correction is a spelling error, **not** capitalization of “insights.” The proposed `Insights` → `insights` edit in `edit_plan.md` conflicts with that instruction. | Do not make a capitalization-only change. Confirm the misspelled word or approved sentence with the document owner, then correct spelling only. |
| Uniform Tracker landing page (p. 4) | The page should be the same for Admin and regular User. One main header (“Update Inventory”) and explanatory notes for all headers need updating, but replacement copy is not supplied. | Preserve identical role presentation; obtain final copy before editing text. |
| Item grouping and order (pp. 7, 11, 13–15) | The PDF has an order conflict: p. 7 says the final group is Tie, Belt, Others; p. 11 shows Belt, Tie, Others. It groups skirt/pinafore/skort in the overview but shows distinct item types on pp. 13–15. | Stakeholder decision: use Tie, Belt, Others, matching p. 7. Keep skirt, skort, and pinafore as separate item cards; group them only in the overview. |
| “Others” and missing item icons (p. 7) | Caps and other items belong under Others; retain a clothes-hanger icon. Items unavailable at a school should not appear. | Fold Cap into Others in the relevant category/navigation model; use the hanger for Others, not as a generic replacement for unavailable item icons. |
| Inventory semantics (pp. 11, 28–32) | Current inventory is what is available now, accumulated donations minus transactions. Disposed/recycling items are gone and must not count. Collection totals are historical and are not current inventory. | Define separate, reconciled measures for current on-hand stock, period/all-time collected, repurposed, and disposed. Validate status/location mappings against the actual data model; the PDF does not specify exact database statuses or formulas. |
| Role-specific categories (pp. 11, 15) | Inventory Overview and Inventory by Items show Admin: Total Pieces, For School, For PSG Activities, For Repurposing; User: Total Pieces, For School, For PSG Activities. Disposal is excluded from current inventory. | Implement these explicit role differences. Do not display percentages on Inventory Overview. |
| Colours (p. 18) | Different Admin/User colour naming is preferred; using the same names is an acceptable fallback if the nuanced distinction is too complex. Multicolour should be stated for multi-colour styles, with the colour bar below the item. | Retain Admin nuanced names and User simple names if the colour data supports them; use a shared naming scheme only as an agreed fallback. Confirm how separate colour records combine into a Multicolour item. |
| Missing size (p. 19) | The PDF requires size detail to be optional and refers to “No Size given” and “(One Size).” | Stakeholder decision: use `No Size given` as both the canonical stored value and exact displayed label. Do not append `(One Size)`. Quantity remains required and size optional. |
| Update Inventory summary/dropdown (pp. 19–20) | The PDF asks what the Summary includes and what the right-side school selector is for; it does not answer the Summary design. | Stakeholder decision: selectors list all active schools plus All Schools, and only Admin may select All Schools. School users stay scoped to their assigned school. Keep proposed Summary contents unresolved; fix selection, modal, scoping, download, and navigation failures. |
| Dashboard date and totals (pp. 29–32) | “Since joining” uses the first donation-drive year; the item view says “since 2026.” Period/drive view needs selection. Sustainability categories are specified, but pieces vs kg and the definition of total waste diverted need confirmation. | Derive the joining year from verified drive history unless the owner confirms 2026 is a fixed programme-wide start. Keep measures clearly labelled and avoid inventing a calculation. |
| Dashboard sections (pp. 31, 34–35) | Remove unsupported trends/sections, retain Sustainability Metrics, and keep Donation volume by drive with no trailing period. The p. 35 note appears associated with the Admin-only collaboration/product cards; it does not clearly make all dashboard sections Admin-only. | Remove the named unsupported charts; retain Donation volume by drive and remove its final period. Confirm the exact scope of the Admin-only note and user visibility of other sections. |
| Report template (feedback PDF p. 36; target PDF pp. 1–8) | The user confirmed the report request refers to the supplied older Admin Analytics & Audit Report, not just the feedback PDF screenshot. | Use [tcc-admin-report-2025 (3) (2).pdf](./tcc-admin-report-2025%20%283%29%20%282%29.pdf) as the 8-page layout/content-structure target. Reproduce its report sections and visual style with current generated data; do not hard-code its April 2026 timestamp or sample figures. Compare actual live-generated output with this target and fix overlap. |
| Schools and assets (pp. 7, 11, 28, 30) | The PDF requests correcting a name, adding Anglo-Chinese School (International) and Kheng Cheng School, and using supplied graphics/links. It mentions a 10-pilot-school dropdown, which may be stale once schools are added. Some graphic links are not present in the parsed PDF text. | Stakeholder decision: selectors list all active schools plus All Schools, with All Schools available only to Admin. Use one canonical school record/name/logo source and obtain/verify assets and missing icon links. Admin school-management UI is a proposed solution, not an explicit design requirement. |

## 2. Consolidated scope

### A. Data integrity and reported technical bugs

These items should be addressed before visual refinements because they affect school data, inventory correctness, or the ability to use the workflows.

1. **Enforce school-level access on the server**
   - School users must see and modify only their own school's inventory, donation drives, templates, and analytics.
   - Admin may access an all-school view where the page supports it.
   - Check every relevant endpoint, not only client filters. Reject unauthorized cross-school reads and writes.
   - Investigate the reported case where St Patrick's staff sees Victoria School uniforms.

2. **Repair Update Inventory interactions**
   - Selecting an existing item must make it appear in the update list.
   - Item-category selection in Add New Piece must work for Admin and User.
   - The selection modal and other dialogs must close cleanly; navigation must remain usable after visiting Update Inventory.
   - Fix school-context mismatches between the selected list and Summary.
   - Apply the approved selector scope: Admin may select any active school or All Schools; school users remain fixed to their assigned school. Do not implement new Summary contents until they are approved.

3. **Repair donation template download and upload**
   - Make the template downloadable for school users, including the reported St Patrick's case.
   - Ensure templates are for the selected school, donation drive, and storage location.
   - Support both basic and comprehensive entry: quantity is required; size details are optional.
   - Store and display the approved missing-size value `No Size given`.
   - Show actionable errors when template generation or upload fails; do not report success for a failed operation.

4. **Correct school and drive filtering**
   - Make the Admin school filter and sorting work in Donation Drives.
   - Ensure school names and logos are resolved consistently.

5. **Verify suspected implementation diagnoses**
   - The second draft identifies possible missing API routes, incomplete modal props, stale hook dependencies, filter mismatches, and a closed backdrop issue. Reproduce each against the current build before changing code.
   - Treat these as investigation leads, not confirmed PDF requirements or verified root causes.

### B. Shared school, item, and inventory rules

- Correct the canonical display name `Anglo-Chinese School (Primary)`.
- Add Anglo-Chinese School (International) and Kheng Cheng School to the applicable school data and views.
- Make school names/logos consistent across Configuration, Uniform Overview, Inventory, Donation Drives, and dashboard.
- Use Tie, Belt, Others for the final group, as approved (matching p. 7; p. 11 differs). Keep skirt, skort, and pinafore as distinct item cards, grouped only in the overview.
- Show all active schools plus All Schools in applicable selectors; only Admin may choose All Schools. Keep school users scoped to their assigned school.
- Items not available for a selected school must not be displayed as available.
- Make current stock, historical collection, repurposing, and disposal distinct measures. Current inventory excludes items that have left inventory; dashboard/report historical collections must not be substituted for on-hand stock.
- Reconcile totals across Inventory Overview, Inventory by Items, and the Dashboard.

### C. Landing page and Uniform Tracker

**Main landing page (PDF p. 2)**
- Correct the noted spelling error only after confirming the intended word/sentence. Do not interpret the feedback as an instruction to change “insights” capitalization.

**Uniform Tracker landing page (PDF pp. 3–4)**
- Keep the same page for Admin and regular User.
- Update the main “Update Inventory” heading and explanatory notes for all headers after approved replacement copy is supplied.

**Uniform Overview (PDF pp. 5–7)**
- Use canonical school names and the approved school selector/list.
- Add “Current overview as of DD Month YYYY.”
- Present the requested four visual groups: formal uniform pieces; Polo and House Shirts; PE Shirt and PE Shorts; Tie, Belt, and Others.
- Fold Cap into Others. Use the clothes-hanger icon for Others and the supplied graphics for Tie, Belt, Cap/Others as appropriate.
- Do not show an item icon when that item is not available at the selected school.
- Clicking an item must leave the Uniform Overview and open the intended Inventory by Items/item view. Confirm the exact destination and title.

**Inventory Overview (PDF pp. 8–11)**
- Use a bold Inventory Overview heading and the requested explanatory copy.
- Show the current inventory date as “Current inventory overview as of DD Month YYYY” (normal case).
- Put Total Pieces Available above the category summaries.
- Use the same current-inventory data as the School Dashboard.
- Admin sees Total Pieces, For School, For PSG Activities, and For Repurposing. User sees Total Pieces, For School, and For PSG Activities.
- Exclude recycling/disposal from current inventory and do not show percentages on this page.
- Aggregate House Shirt and PE Shirt totals across colours here; retain colour-level detail in item views.
- Use verified supplied graphics and icons.

**Inventory by Items (PDF pp. 12–15)**
- Show the current-inventory date and the note: “Click on an item to find out more. Note: The display of sizes is optional.”
- Apply the approved item order/grouping while preserving distinct item types.
- Admin sees Total Pieces, For School, For PSG Activities, For Repurposing. User sees Total Pieces, For School, For PSG Activities. Do not show For Recycling/Disposal as current inventory.
- For All Schools, aggregate every school; use an agreed neutral/all-schools icon treatment rather than an arbitrary school's logo or item graphic.

**Inventory by Item detail (PDF pp. 16–18)**
- Add “View quantities of individual uniform items,” “Current inventory by item as of DD Month YYYY,” and “Note: The display of sizes is optional.”
- Show “Multicolour” for an item with multiple colour styles and place its colour bar below the item.
- Use the approved school colour data. Prefer nuanced Admin names and simpler User names; use the same names for both only if the separate mapping is not practical and that fallback is approved.

### D. Update Inventory and templates

- Use a bold Update Inventory heading.
- For school users, show their school name and logo; do not allow school users to switch to another school's data.
- Allow Admin to select any active school or All Schools; keep school users fixed to their assigned school.
- Make selecting existing pieces, adding new pieces, and category selection work end to end.
- Keep quantity mandatory and size optional in basic and comprehensive donation templates; represent missing size as `No Size given`.
- Show a clear Summary, but agree its contents and the school selector interaction before implementing a new Summary design.
- Ensure all updates use the correct school, item, status, and location and preserve inventory totals.
- Test modal close behaviour, template download, upload validation, and navigation in both Admin and school-user views.

### E. Donation Drives and Collaborations

**Donation Drives (PDF p. 26)**
- Show the school logo before the school name in User view.
- Add a working Admin school filter and sorting.
- Use a bold heading, “Donation drives as of DD Month YYYY,” and the description: “Resources and info materials to organise and manage donation drives.”
- Verify template downloads from this page.

**Collaborations (PDF p. 27)**
- Show “Coming soon!” in User view.
- Leave the Admin view as it is for this scope. Do not expand or redesign the Admin section.

### F. School Dashboard and reporting

**Collection Overview (PDF pp. 28–29)**
- Rename “Go to Inventory” to “Go to Uniform Tracker.”
- Put Total Pieces Collected above the category totals.
- Use the requested icons for For School, For PSG Activities, For Repurposing, and For Recycling/Disposing.
- Add “Since joining the programme in YYYY,” where YYYY is the first donation-drive year once the source of that date is verified.
- Match the header style to the other Dashboard section headings.

**Collection and current inventory by item (PDF pp. 29–30)**
- Provide both “Collection Overview by Item (since YYYY)” and “Current Inventory by Item (as of DD Month YYYY).”
- Use historical donation/transaction data for collection and current on-hand balances for current inventory.
- Confirm whether “since 2026” is fixed or should be derived per school.

**Collection Overview by Period/Drive (PDF p. 30)**
- Allow selection by reporting period or donation drive.
- Use consistent labels: For School, For PSG Activities, For Repurpose, For Recycling/Disposing, and Diverted Weight.
- Use the same icons as the Collection Overview and the supplied Diverted Weight graphic.

**Sustainability and remaining Dashboard sections (PDF pp. 31–35)**
- Remove Donation trends, Status breakdown, Donation breakdown, and other sections the PDF says do not add useful information.
- Retain Sustainability Metrics with subtitle: “Pre-loved uniforms re-used or repurposed and diverted from waste.”
- Include Re-used (by school or PSG), Repurposed (TCC), Disposed, and a total below labelled Total waste diverted.
- Confirm units and exact total calculation before implementation; do not infer that disposed items are part of “diverted.”
- Keep Donation volume by drive and remove the trailing period from its subtitle.
- Confirm which additional cards/sections are Admin-only; keep Collaborations and Products created Admin-only as indicated by the p. 35 screenshot/comment.

**Admin Analytics & Audit Report**
- Use the supplied [tcc-admin-report-2025 (3) (2).pdf](./tcc-admin-report-2025%20%283%29%20%282%29.pdf) as the confirmed 8-page template target.
- Reproduce its structure: Part A all-time network snapshot, school/category inventory, repurposing colour breakdown and product projections; Part B reporting-year activity, circularity/rankings, sustainability, cooperation, drive participation, and active drives.
- Keep report figures, reporting period, as-of timestamp, and prepared-by value data-driven; do not copy the sample PDF's values or personal details as constants.
- Fix visible table/text overlap and compare generated output at realistic data volumes against the supplied template.

## 3. Recommended delivery sequence

1. **Confirm decisions and assets**
   - Confirm remaining open decisions: Summary contents, dashboard units/formulas and dates, colour treatment, dashboard section visibility, landing-page replacement copy, and required assets. Category order, school-selector scope, missing-size value, and report target are approved.
   - Supply or validate icon/colour assets and the missing graphic links.
2. **Security and data correctness**
   - Enforce school scope on APIs and verify role access.
   - Define and test current-vs-historical calculations and reconciliation.
   - Correct canonical school/item data and apply the approved missing-size handling.
3. **Repair operational workflows**
   - Fix Update Inventory selection/modal/navigation issues.
   - Fix school/drive filters and template download/upload.
4. **Update Uniform Tracker pages**
   - Apply approved names, dates, grouping/order, role-specific cards, icons, and item detail display.
5. **Update Dashboard, collaborations, and report**
   - Separate collection from current inventory; implement approved period/sustainability metrics and section visibility.
   - Restore/repair the report against the agreed target.
6. **Regression and acceptance**
   - Test Admin and school-user flows, school isolation, totals, dates, assets, downloads, and report output.

## 4. Acceptance criteria

- A school user cannot read or update another school's data, including through direct API requests, and cannot select All Schools; Admin can select any active school or All Schools.
- St Patrick's staff sees St Patrick's items, not Victoria School items; the same test passes for other schools.
- Selecting an item in Update Inventory displays it in the update list and does not freeze navigation.
- Donation templates download for the correct school/drive/location and accept quantity with optional size.
- School names/logos are consistent, including Anglo-Chinese School (Primary), and the two requested schools are available as approved.
- Uniform Overview hides unavailable items and its item navigation leads to the correct Inventory view.
- All applicable inventory pages use the approved Tie, Belt, Others order, group skirt/skort/pinafore only in the overview while preserving separate item cards, and apply role-specific summaries and colour treatment.
- Selectors list all active schools plus All Schools where applicable; only Admin can choose All Schools, and school users remain scoped to their assigned school.
- Missing size is stored and displayed exactly as `No Size given`; size remains optional and quantity required.
- Current inventory excludes disposed/recycled items and reconciles between Inventory Overview and Dashboard.
- Historical collected totals remain distinct from current on-hand inventory.
- Dashboard dates, period/drive selection, sustainability labels, icons, and Admin-only sections match the approved decisions.
- The Admin Analytics & Audit Report follows the supplied 8-page template structure and visual style, uses dynamic current data, and has no overlapping table content.
- The corrected landing-page sentence addresses the spelling error without an unsupported capitalization change.

## 5. Approved decisions and remaining questions

The following decisions are approved:

1. **Item order and grouping:** Tie, Belt, Others. Keep skirt, skort, and pinafore separate as item cards, grouped only in the overview. This follows p. 7; p. 11 lists Belt before Tie.
2. **School selector/list:** All active schools plus All Schools; only Admin may select All Schools. School users remain scoped to their assigned school.
3. **Size fallback:** Store and display exactly `No Size given`; do not append `(One Size)`. Size is optional; quantity is required.
4. **Report target:** The supplied `tcc-admin-report-2025 (3) (2).pdf` is the confirmed 8-page Admin Analytics & Audit Report template. Match its structure/style while using live generated values rather than hard-coding its sample data.

### Remaining questions before implementation

1. **Update Inventory Summary:** What should it contain, and should it summarize the selected school, selected items, or both?
2. **Colours and All Schools imagery:** Approve nuanced Admin/simple User colour names where supported? What neutral item imagery should All Schools use?
3. **Dashboard dates and metrics:** Is “since 2026” fixed or school-specific? Should Sustainability values be pieces, kg, or both, and how exactly is Total waste diverted calculated?
4. **Dashboard visibility:** Which sections should school users see? Confirm the p. 35 Admin-only note applies to Collaborations and Products created and identify any other affected sections.
5. **Landing copy:** What exact misspelling/sentence should be corrected, and what are the approved Uniform Tracker header/explanatory notes?
6. **Assets:** Please provide or confirm the approved graphics, colour-code sheet, and missing icon links referenced in the feedback PDF.
