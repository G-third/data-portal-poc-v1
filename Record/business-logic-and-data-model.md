# Data Portal v2: Business Logic and Data Model

This document captures the shared understanding of the business context, entity hierarchy, relationships, status systems, and integrity rules that underpin the NBIR Gateway portal. It is the canonical reference for the data layer.

## 1. Business Context

The NBIR Gateway is a Business-to-Government (B2G) portal used by Parent Companies and their accredited operating companies to manage compliance, accreditation, financial reporting, quality assurance, and funding interactions with the fictional **National Built Infrastructure Regulator** (NBIR).

- **Portal users** are staff acting on behalf of a Parent Company. The portal is single-PCOM at any given moment, with a switcher for users who have access to more than one.
- **NBIR** is the regulator on the other side. The portal is the formal interface through which NBIR communicates with the regulated entities.
- **Domain:** Australian infrastructure, civil engineering, and quality management. Addresses, locations, and naming conventions are AU-specific.

The system was originally extracted from healthcare wireframes and refactored to this domain. All data is fictitious.

## 2. Entity Hierarchy (three tiers)

The portal operates on a strict three-level hierarchy. Every relationship in the system is anchored to this shape.

```
Tier 1: PCOM  (Parent Company)
        ParentId: null
        Required: full corporate info.

Tier 2: One Account record per company. Carries one OR BOTH Types:
        Type A  →  ACCO  (Accredited Company)
        Type B  →  AFCO  (Affiliated Partner)
        ParentId: a PCOM. (Affiliated Partner has its OWN PCOM, not the
        ACCO it partners with.)

Tier 3: BRCH  (Branch / Site)
        ParentId: an ACCO.
        BRCHes only exist when their parent Tier 2 Account carries Type A.
```

A Tier 2 Account can be:
- **Type A only** ("Accredited"): regulated by NBIR, full info, has Sites.
- **Type B only** ("Affiliated"): in a contract with one or more ACCOs, minimal info needed because NBIR does not regulate them.
- **Type A AND Type B simultaneously**: a fully accredited company under its own PCOM that is also affiliated to another ACCO via a contract.

## 3. Salesforce Mapping

The system is shaped to match a Salesforce data model and will be portable to one if it ever moves beyond prototype.

| Concept | Salesforce equivalent |
|---|---|
| All four entity record types | Single `Account` object with Record Type discriminators (`PCOM`, `ACCO`, `AFCO`, `Site`). |
| Parent-child relationships | Standard `ParentId` field on `Account`. |
| Contact | Standard `Contact` object. |
| Contact-to-Account relationships | `AccountContactRelation` (many-to-many junction). |
| AFCO ↔ ACCO partnerships | Account-Account relationship junction (one record per active contract). |

## 4. Entity Definitions

### 4.1 Parent Company (PCOM)
- The top-level corporate group.
- The main "bucket" NBIR works with to oversee compliance of the group's ACCOs.
- Required fields: name, registration (ABN, ACN), business + emergency contact, email, website, address.
- Identifier: `PCOM-NNNNN`.

### 4.2 Accredited Company (ACCO)
- A Tier 2 entity with Type A.
- Officially accredited by NBIR. Carries full compliance obligations.
- Required fields: name, description, ABN, ACN, business + emergency contact, email, website, address, accreditation status, rating, operational status.
- Has zero or more BRCHes (Sites).
- Identifier: `ACCO-NNNNN`. Persistent and unique per Account.

### 4.3 Affiliated Partner (AFCO)
- A Tier 2 entity with Type B.
- A company in a formal contract with one or more ACCOs.
- NBIR does not regulate AFCOs directly. Their record exists in the system to capture the contract relationship, not their internal compliance state.
- Required fields: name, identifier, operational status. (Other fields populated only if the Account also carries Type A.)
- AFCOs have their OWN PCOM. They are not children of the ACCO they partner with.
- Identifier: `AFCO-NNNNN`. Persistent and unique per Account.

### 4.4 Site / Branch (BRCH)
- A Tier 3 entity. Physical location (depot, project office, plant).
- Always a child of an ACCO (a Tier 2 Type A record). Never a child of an AFCO.
- Inherits its compliance status from the parent ACCO.
- Required fields: name, description, address, business + emergency contact, email, website, account type, asset transfer status, operational status. Compliance status is derived from parent.
- Identifier: `BRCHO-NNNNN`.

### 4.5 Contact
- A person associated with one or more Accounts of any Tier.
- Holds an operational role at each association (their job) and zero or more compliance designations at each association (NBIR-defined regulatory functions).
- Carries personal details, communication details, name effective date, portal notification email. Discontinuation tracked if the contact leaves.
- Identifier: `CRL-NNNNN`.

## 5. Relationship Rules

### 5.1 PCOM to Tier 2
- A PCOM owns its own ACCOs and AFCOs via standard parent-child relationships.
- An AFCO that appears in another PCOM's portal view is there because of a contract with one of that PCOM's ACCOs, not because of ownership.

### 5.2 ACCO to Site
- Sites belong only to ACCOs (Tier 2 records with Type A).
- If an Account loses its Type A classification, its Sites remain in the data but inherit the new compliance status (Suspended, Lapsed, Revoked, etc.).

### 5.3 AFCO to ACCO (the contract)
- The partnership between an AFCO and an ACCO is modelled as an Account-Account Relationship (a junction record).
- Each contract carries its own lifecycle: start date, end date, status.
- Type B classification on an Account is *derived* from the existence of at least one active contract junction with an ACCO. When the last such contract expires, Type B drops.

### 5.4 Type A and Type B on the same Account
- A Tier 2 Account can carry both Types simultaneously.
- This happens when a fully accredited company under its own PCOM is also affiliated to another ACCO via a contract.
- In the data, this is one row in `accounts.json` that has both an `acco_id` and an `afco_id`, with derived types `["A", "B"]`.

### 5.5 Contact to Account
- Many-to-many via `account_contact_relations.json`.
- Each row is one (Contact, Account) tuple, carrying that association's operational role, compliance designations, start date, and end date.
- A single contact can hold many associations across different Tiers and Accounts.

## 6. Status Systems

### 6.1 Operational Status (physical, stored)
Applies to PCOM, ACCO, AFCO, and BRCH records.
- `Operational` (running normally)
- `Inactive` (temporarily not running; was previously called "Non-operational")
- `Decommissioned` (permanently shut; was previously called "Closed")

### 6.2 Compliance Status (derived from parent's Type A state)
Applies to BRCH records. Inherited from the parent ACCO.
- `Accredited` (parent has active Type A)
- `Suspended` (parent's Type A is on hold, e.g. under review or audit)
- `Lapsed` (parent's Type A expired without renewal)
- `Revoked` (parent's Type A was withdrawn by NBIR)
- `Not Accredited` (parent never had Type A; should not normally occur for a BRCH, but kept as a safe default)

These two dimensions are independent. A site can be Operational + Suspended (running normally but parent under review), Inactive + Accredited (paused but parent fine), Decommissioned + Lapsed (closed permanently after parent dropped accreditation), and so on.

### 6.3 Accreditation Status (on ACCOs)
The state of the ACCO's Type A classification.
- `Accredited`, `Suspended`, `Lapsed`, `Revoked`, `Not Accredited`.
- Reused as the source of truth for BRCH `complianceStatus` (which is derived).

## 7. Identifier Rules

- `PCOM-NNNNN`, `ACCO-NNNNN`, `AFCO-NNNNN`, `BRCHO-NNNNN`, `CRL-NNNNN`.
- Each Account gets at most one of each identifier type, persistent for the life of the Account.
- A Tier 2 Account that holds both Types simultaneously carries BOTH an `acco_id` and an `afco_id` on the same record.
- **On re-accreditation after a lapse, the same `acco_id` is reused.** This preserves historical lineage in dashboards and audit views.

## 8. Address Model

All four record types carry a full address.

```
{
  "street": "...",
  "suburb": "...",
  "state": "NSW|VIC|QLD|WA|SA|TAS|ACT|NT",
  "postcode": "...",
  "country": "Australia"
}
```

`country` defaults to `Australia` for every record.

## 9. Contact Role Model

Each row in `account_contact_relations.json` is one (Contact, Account) tuple and carries two distinct role concepts:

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

### 9.1 Operational Role
- A single string per association.
- Describes the contact's job position at that entity (HR Manager, CFO, Finance Officer, Site Manager, etc.).
- Defined by the employing entity. Changes when the person moves jobs.
- Free-text in practice but can be controlled by a vocabulary later.

### 9.2 Compliance Designations
- A multi-select array per association.
- Defined by NBIR (or by the entity for NBIR's purposes).
- Locked vocabulary: `Primary Contact`, `Account Administrator`, `Owner`.
- Granted or revoked independently of employment.

### 9.3 is_primary_employer
- Boolean per association.
- True for the entity the contact considers their "home" employer.
- Exactly one association per contact has `is_primary_employer: true`.
- Distinct from the `Primary Contact` compliance designation; do not confuse them.

### 9.4 Integrity Rules
- **At most one `Primary Contact` per `account_id`** across all relation rows. Granting to a new contact reassigns it from the previous holder.
- **At most one `is_primary_employer: true` per `contact_id`** across all relation rows.

## 10. Compliance Submissions Model

Submissions are the unit of regulatory interaction between a portal user and NBIR.

### 10.1 Eight Submission Types

| Prefix | Type | Scope | Notes |
|---|---|---|---|
| `NCA-` | New Company Accreditation | PCOM | Applying to register a new ACCO under the user's PCOM. |
| `AR-` | Accreditation Renewal | ACCO | Visible only when the ACCO's accreditation state is `Suspended`, `Lapsed`, or `Revoked`. Never visible when `Accredited` or `Not Accredited`. |
| `D-` | Determination | PCOM | Requesting an official ruling or change in circumstance. |
| `FR-` | Financial Report | PCOM or ACCO | Periodic financial disclosures. |
| `QR-` | Quality Report | ACCO or BRCH | Outcome drives the ACCO's `rating`. |
| `FU-` | Funding Request | BRCH | Funding asks tied to a specific site. |
| `RC-` | Ratings Challenge | ACCO | Filed in response to a `QR-` outcome. Carries `related_submission_id` pointing back to the originating QR. |
| `CA-` | Compliance Action Response | Any scope | **NBIR-initiated.** A response is required from the submitter. Models cases like "Awaiting updated insurance certificate" or "Environmental impact statement required". |

### 10.2 Lifecycle (six states)

```
Submitted → Under Review → (Action Required ↔ Returned for Correction) → Approved | Closed
```

State definitions:
- `Submitted`: filed by the user, awaiting NBIR acknowledgement.
- `Under Review`: NBIR is actively assessing.
- `Action Required`: NBIR has asked for more information; user must respond.
- `Returned for Correction`: NBIR rejected the submission with feedback; user must resubmit.
- `Approved`: accepted, terminal.
- `Closed`: terminal catch-all (withdrawn, completed, or finalised after Approved).

The original "Pending" state from the legacy data is retired in favour of the more specific `Submitted` and `Under Review`.

### 10.3 Submission Record Shape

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

Field rules:
- `scope_type` is one of `PCOM`, `ACCO`, `BRCH`.
- **A submission belongs to an entity, not to a contact.** The contact is the *submitter* via `submitted_by_contact_id`. This distinction matters when the contact moves jobs or is discontinued: the submission stays with the entity.
- `next_action_due` is populated only when status is `Action Required` or `Returned for Correction`.
- `related_submission_id` is populated only on `RC-` records, pointing back to the originating `QR-`.

### 10.4 Submission Card Visibility (the cascading filter on the Compliance page)

| Scope selected | Visible submission types |
|---|---|
| PCOM (default) | `NCA-`, `D-`, `FR-` |
| ACCO, no Site | `FR-`, `QR-`, plus `AR-` if state-gated |
| ACCO + Site | `QR-`, `FU-` |

The `AR-` card is additionally gated on the ACCO's accreditation status:
- Visible when status is `Suspended`, `Lapsed`, or `Revoked`.
- Hidden when status is `Accredited` (renewal not needed) or `Not Accredited` (use `NCA-` instead).

State-gated cards are displayed dimmed with a tooltip explaining why, not removed from the layout.

### 10.5 Ratings, Quality Reports, and Challenges

The ACCO's star `rating` (1 to 5) is the outcome of one or more `QR-` Quality Reports assessed by NBIR. If the ACCO disputes the rating, they file an `RC-` Ratings Challenge. The `RC-` record carries `related_submission_id` pointing back to the `QR-` whose outcome is being challenged. This creates an audit trail from rating → assessment → challenge.

## 11. Constraints and Integrity Rules (consolidated)

- A BRCH exists only when its parent Tier 2 Account carries Type A.
- An AFCO has its own PCOM. AFCO is never a child of an ACCO.
- Type A and Type B on a Tier 2 Account are both derived from relationship state (active accreditation and active contract junctions respectively). Never stored as a flag.
- `acco_id` and `afco_id` are persistent per Account. Reused on lifecycle re-grants.
- Each account has at most one `Primary Contact` compliance designation across all its relation rows.
- Each contact has at most one `is_primary_employer: true` across all their relation rows.
- A `BRCH` has at most one parent `ACCO`.
- A `Contact` may have many simultaneous (Contact, Account) tuples, each with its own role data.
- Discontinued contacts retain their historical relation rows (greyed in the UI), not deleted.

## 12. Data Files (normalised)

The portal reads from six flat collections. Each entity appears exactly once in its file.

```
data/
├─ accounts.json                   # PCOM, ACCO, AFCO records
├─ sites.json                      # BRCH records
├─ contacts.json                   # Contact records
├─ account_contact_relations.json  # (Contact, Account) tuples with roles + designations
├─ contracts.json                  # (AFCO, ACCO) tuples representing partnerships
└─ submissions.json                # compliance submissions
```

Hierarchical views (e.g. "all Sites under this ACCO", "all Contacts at this Account", "active contracts for this AFCO") are assembled by selectors at read time in the UI layer.

## 13. Open Items Specific to the Data Layer

The following are deliberately deferred and not yet modelled:
- **Documents** attached to Sites, Contacts, or Submissions.
- **Change history / audit log** on Contacts and Accounts.
- **Funding & Projects** as a first-class entity (the dashboard currently mentions projects but their data model is parked).
- **Settings / application preferences** beyond the dashboard column order persisted in localStorage.

These will be added in subsequent passes once the core entities are in place.
