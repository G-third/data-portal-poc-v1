# Data Portal v2 Redesign: Locked Decisions

**Date:** 2026-05-28
**Source:** Multi-session `grill-me` planning session (2026-05-25 to 2026-05-28)
**Status:** Design phase complete. Ready to enter implementation.

This document captures the sixteen sections of locked decisions made during the redesign grill. For the underlying business logic and data model, see [business-logic-and-data-model.md](business-logic-and-data-model.md).

## 1. Project Direction

Wholesale redesign of the NBIR Gateway prototype. Four initiatives running in parallel:
1. Visual and structural redesign (sterile, technical, professional, scalable).
2. Data model expansion (normalised, addresses, statuses, more records).
3. Compliance form functionality (deferred to a later phase).
4. Dashboard with visualisations (charts parked for v1, structure ready for them).

Audience: B2G compliance officers and admins working on behalf of a Parent Company. Not the regulator's view. Single-PCOM portal experience with multi-PCOM switching for users with access to several.

## 2. Stack and Tooling

- **Vite + React + TypeScript.** Shallow component tree, obvious file layout.
- **shadcn/ui + Tailwind v4.** Theme lives in `globals.css` via `@theme`. Components copy-pasted into the repo.
- **theme-bridge.css** maps proto/Stylist output (raw CSS token variables) to shadcn's expected variable names. Decouples proto/Stylist's evolving naming from shadcn's contract.
- **@dnd-kit/sortable** for dashboard column reordering.
- **shadcn DataTable** (TanStack Table) for the submissions table on the Compliance page.
- **shadcn Combobox** (Command + Popover) for the cascading scope selector.
- **localStorage** for prototype state (column order, dark-mode pref).

## 3. Data Model

Single `Account` object classified by Tier and (at Tier 2) Type.

```
Tier 1: PCOM (Parent Company)
        Full corporate info. Always parent of Tier 2 records.

Tier 2: One Account record per company. Carries one or both Types:
        Type A → Accredited (ACCO): regulated by NBIR, full info, has Sites.
        Type B → Affiliated (AFCO): in contract with one or more ACCOs.
        Same record can be both A and B simultaneously.

Tier 3: BRCH (Branch / Site)
        Only exists when the parent Tier 2 has Type A.
        Compliance status inherits from parent.
```

Key rules:
- Every Tier 2 has its own PCOM. AFCOs are not children of the ACCOs they partner with; partnerships are separate Account-Account contract records.
- Type is derived from relationships, never stored as a flag.
- UI labels: "Accredited" / "Affiliated", never "A" / "B".
- Identifiers (`acco_id`, `afco_id`) are persistent and unique per Account. Reused on re-accreditation.
- AccountContactRelation: many-to-many Contact ↔ Account.
- Addresses: full `{ street, suburb, state, postcode, country }` on all four record types. Country defaults to `Australia`.

BRCH status split into two dimensions:

| Field | Stored on | Values |
|---|---|---|
| `operationalStatus` | BRCH (physical) | `Operational` / `Inactive` / `Decommissioned` |
| `complianceStatus` | Derived from parent ACCO | `Accredited` / `Suspended` / `Lapsed` / `Revoked` / `Not Accredited` |

Status value renames from legacy: `Non-operational` to `Inactive`, `Closed` to `Decommissioned`.

Contacts model:

```json
{
  "contact_id": "CRL-10042",
  "account_id": "ACCO-00123",
  "operational_role": "HR Manager",
  "compliance_designations": ["Primary Contact", "Account Administrator"],
  "is_primary_employer": true,
  "start_date": "2022-01-15",
  "end_date": null
}
```

- `operational_role`: job position. One string per association.
- `compliance_designations`: NBIR-defined regulatory functions, multi-select array. Locked vocabulary: `Primary Contact`, `Account Administrator`, `Owner`.
- `is_primary_employer`: contact's home employing entity. One `true` per contact.
- Integrity: at most one `Primary Contact` per `account_id`; at most one `is_primary_employer: true` per `contact_id`.

## 4. JSON File Structure (normalised)

```
data/
├─ accounts.json                   # PCOM, ACCO, AFCO records
├─ sites.json                      # BRCH records
├─ contacts.json                   # Contact records
├─ account_contact_relations.json  # many-to-many with role + designations
├─ contracts.json                  # AFCO ↔ ACCO partnerships
└─ submissions.json                # compliance submissions
```

Each Account appears exactly once. React layer denormalises via selectors for views. The existing `affiliated_companies[]` nesting (which conflated partnerships with ownership) is fully removed on the restructure.

## 5. Compliance and Submission System

Eight submission types:

| Prefix | Type | Scope | Notes |
|---|---|---|---|
| `NCA-` | New Company Accreditation | PCOM | Applying to register a new ACCO. |
| `AR-` | Accreditation Renewal | ACCO | State-gated: only shows for `Suspended`, `Lapsed`, `Revoked`. Never `Accredited`. |
| `D-` | Determination | PCOM | Request a ruling. |
| `FR-` | Financial Report | PCOM or ACCO | Periodic financial disclosures. |
| `QR-` | Quality Report | ACCO or BRCH | Outcome drives ACCO `rating`. |
| `FU-` | Funding Request | BRCH | Funding asks tied to a site. |
| `RC-` | Ratings Challenge | ACCO | Derivative of a `QR-`; has `related_submission_id`. |
| `CA-` | Compliance Action Response | Any | NBIR-initiated; response required. |

Six lifecycle states:

```
Submitted → Under Review → (Action Required ↔ Returned for Correction) → Approved | Closed
```

Submission record schema:

```json
{
  "submission_id": "QR-2025-0089",
  "submission_type": "Quality Report",
  "subject": "Q3 2025 Quality Report - North Sydney Depot",
  "scope_type": "BRCH",
  "scope_id": "BRCHO-00120",
  "submitted_by_contact_id": "CRL-10001",
  "date_submitted": "2025-09-15",
  "last_updated": "2025-09-22",
  "status": "Under Review",
  "next_action_due": "2025-10-15",
  "related_submission_id": null
}
```

A submission belongs to an entity (`scope_type` + `scope_id`), not to a contact. The contact is the submitter via `submitted_by_contact_id`.

Submission card visibility rules:

| Selection | Visible cards |
|---|---|
| PCOM | NCA, D, FR |
| ACCO, no Site | FR, QR, AR (if state-gated) |
| ACCO + Site | QR, FU |

Disabled (state-gated) cards are dimmed, not hidden, with an explanatory tooltip.

Mock submissions plan (held, not written): 20 records for PCOM-00001, sorted most-recent-first, state-driven:
- NCS (`ACCO-00015`, Lapsed) gets an in-flight `AR-` in `Action Required`.
- Decommissioned BRCH (`BRCHO-00127`, Canberra) gets historical `FU-` and `QR-`, both `Closed`.
- Inactive BRCH (`BRCHO-00123`, Dandenong South) gets a `QR-` in `Returned for Correction`.
- At least one `RC-` pointing back to a `QR-` from a sub-5-rating ACCO.
- Spread of `FR-`, `QR-`, `D-`, `NCA-`, `CA-` across PCOM/ACCO/BRCH scopes with realistic 2024-2025 dates and mixed statuses.

## 6. Information Architecture

Sidebar (left, fixed):

```
🔍 Search                       (top, opens Cmd+K palette)

● Dashboard
  Companies
  Sites
  Contacts
  Compliance & Accreditation

────── (bottom of stack)
👤 Alex Hartwell ⋯              (profile chip with 3-dot menu)
   National Infrastructure Solutions Ltd
                                ⋯ menu: About this portal · Profile · Application Settings
```

Global header (y=0, full width):
- Left: `NBIR Gateway / National Infrastructure Solutions Ltd ▾` (Vercel-style PCOM switcher chip).
- Right: dark-mode toggle.

PCOM switcher behaviour:
- Click opens dropdown listing accessible PCOMs (search input if >5).
- Single-PCOM users get a static label.
- Switching redirects to `/dashboard` to avoid stale drill-down state.

No footer.

## 7. Dashboard Layout (Inbox-first)

Top of main content:
- "Parent Company Information" accordion, collapsed by default. Contains org details + `Edit Company Info`. Fixed, not draggable.

Below: 4 equal-width responsive columns, each a clear container. Drag handle (⋮⋮) top-right reorders into the 4 fixed slots. Snap. No resize. Layout persists in localStorage.

Default order:
1. **To Action** (multi-card stack): curated actionables derived from data. Action Required, Returned for Correction, Lapsed Accreditations, Upcoming Deadlines.
2. **Recent Activity** (single card): chronological feed of submission events.
3. **Notifications** (single card, email-like): NBIR and system messages. Read/unread state, "Mark all read". Deep-links to related submissions.
4. **Stats** (multi-card stack, FYI altitude): Accredited Companies, Affiliated Partners, Sites, Contacts, Avg Rating, Open Submissions.

No charts in v1, parked.

## 8. Companies Area

List page: two tabs (`Accredited`, `Affiliated`). No "All" view.

Accredited columns: ID, Company Name, Rating, Accreditation Status, Operational Status, Sites (count), Action.

Affiliated columns: ID, Company Name, Parent Company, Works With (chips), Active Contracts, Operational Status, Action.

Type A+B records appear in both tabs.

Company detail page:
1. Back link.
2. Page header with entity badge(s).
3. Company Information accordion (collapsed). Registration, contact, address, plus accreditation block only if Type A. `Edit Company Info` inside.
4. At-this-company summary row: three derived cards (To Action scoped, Recent Activity scoped, Compliance Status with quick CTA).
5. Tabbed inner tables:
   - Sites (only if Type A): operational + compliance status columns.
   - Affiliated Partners (only if Type A): AFCOs this ACCO has contracts with, contract start/end.
   - Contacts (always): from AccountContactRelation.

Pure Type B view from our side: stripped detail page. No accreditation block. Single "Contracts with us" panel replaces the summary row. Only `Contacts` tab.

## 9. Sites Area

List page: single table with filter chips. Filters: operational status, compliance status, state, parent ACCO (multi-select). Live counts on chips.

Columns: ID, Site Name, Parent ACCO, Location (`Suburb, State`), Operational Status, Compliance Status, Action.

Site detail page:
1. Back link.
2. Page header `[Site] BRCHO-00120`, parent context as breadcrumb pill.
3. Site Information accordion (collapsed): full address, business + emergency contacts, account type, asset transfer status, inherited compliance status block (read-only with link to parent ACCO).
4. At-this-site summary row (three derived cards).
5. Tabbed inner tables: Submissions, Contacts.

Documents tab deferred.

## 10. Contacts Area

List page: single table with filter chips. Filters: operational role, compliance designation, associated entity, status (Active default, "Include discontinued" toggle).

Columns: ID, Name, Position, Operational Roles (chips, capped at 3 with `+N more`), Compliance Designations (chips), Primary Employer (entity name with type icon), Email, Phone, Action. Discontinued contacts shown greyed + small `discontinued` pill.

Contact detail page:
1. Back link.
2. Page header `[Contact] CRL-10001 · Mark Taylor`, `discontinued` chip if applicable.
3. Personal Information accordion (collapsed). Discontinuation sub-section if applicable. `Edit Contact` inside.
4. At-this-contact summary row: Associations count + primary highlighted, Submissions filed count + most recent, Status with last-updated.
5. Tabbed inner tables:
   - Associations: one row per (contact, entity). Columns: entity type, entity name, operational role, compliance designations, primary employer flag, start date, end date. Ended relationships always visible, greyed.
   - Submissions: where `submitted_by_contact_id` matches.

Row semantics across the app:
- Contacts list: one row per contact (collapsed chips across associations).
- Contact detail Associations: one row per (contact, entity) tuple.
- Entity detail Contacts tab: one row per contact at that entity.

## 11. Compliance & Accreditation Page

Two zones:

**Top: "Start a new submission".**
- Two-step cascading combobox (Step 1: Company, Step 2: Site). Sectioned groups in Step 1 (`Parent Company` / `Accredited Companies`). Inline status chips on each option. "Submit at company level" replaces "No Site selected". `×` clear button.
- Submission cards with type icon, title, one-line description, hover lift, click to (parked) form. State-gated cards dimmed with explanatory tooltip.

**Bottom: "All submissions" data table.**
- shadcn DataTable. Independent from the selector above.
- Columns: Submission ID, Type, Subject, Scope (chip), Submitted By, Date Submitted, Last Updated, Status, Action.
- Filter chips: Status (multi), Type (multi), Scope (PCOM/ACCO/BRCH), Date range, Submitted By. Live counts.
- Default sort: Last Updated descending.
- Status badges colour-coded per lifecycle state.

No page-level summary stats row (the dashboard already carries these).

## 12. Migration Strategy

Vite at the repo root. Existing HTML moves to `legacy-html/` as a temporary working reference during the rebuild. `legacy-html/` is deleted when v2 reaches feature parity.

## 13. Responsive Strategy

Responsive degradation, desktop-first. Sidebar collapses to drawer below the laptop breakpoint. The 4 dashboard columns reflow to 2 then 1. Drag-and-drop disabled on touch (default layout). Tables become horizontally scrollable.

## 14. Typography and Colour

- **Font:** IBM Plex Sans for everything, including IDs and table data. Tabular numerals enabled (`font-feature-settings: "tnum"`) where columns of numbers or IDs need alignment.
- **Base size:** 14px. Scale steps from there.
- **Palette:** shadcn neutral. Pure `#FFFFFF` light, pure `#000000` dark, neutral greys between.
- **Status colours retained** from the existing tokens, mapped into shadcn variables: `--success`, `--warning`, `--destructive`, `--info`.
- Theme overridable later by proto/Stylist output via `theme-bridge.css`.

## 15. Deferred / Parked

- Compliance forms (the eight submission flows): explicit user deferral, build later.
- Submission detail page content: parked, routes to a placeholder for now.
- Edit / Update forms (company info, site info, contact info): parked.
- Dashboard visualisations / charts: parked. Layout slot reservable on a later pass.
- Projects and Funding: deferred until user defines the data model.
- Documents (on Site detail, Contact detail): not modelled yet.
- Audit / History tab on Contact detail: deferred until change-tracking is modelled.
- Application Settings page behind the profile chip's 3-dot menu: wired later.

## 16. Recommended Action Sequence

When ready to start building:

1. Set up Vite + React + TS + Tailwind v4 + shadcn at repo root. Move existing HTML to `legacy-html/`.
2. Define TypeScript interfaces for the locked schema (Account, AccountContactRelation, Contract, Site, Submission, Contact).
3. Write the normalised JSON files (`accounts.json`, `sites.json`, `contacts.json`, `account_contact_relations.json`, `contracts.json`, `submissions.json`), migrating and expanding existing data per the locked schema, including the 20 mock submissions.
4. Build the app shell: sidebar, global header, PCOM switcher chip, dark-mode toggle, search palette trigger, profile chip menu.
5. Build the Dashboard (top accordion, 4 draggable columns, derived data flowing into each).
6. Build the Companies list and detail pages.
7. Build the Sites list and detail pages.
8. Build the Contacts list and detail pages.
9. Build the Compliance & Accreditation page (cascading selector + cards + DataTable).
10. Polish responsive behaviour at each breakpoint.
