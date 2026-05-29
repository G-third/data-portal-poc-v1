/**
 * Common types shared across the entity schema.
 *
 * Source of truth for the data model is Record/business-logic-and-data-model.md.
 * Keep this file in sync with that document when any field, enum, or constraint
 * changes there.
 */

/** Australian states and territories. */
export type AustralianState =
  | "NSW"
  | "VIC"
  | "QLD"
  | "WA"
  | "SA"
  | "TAS"
  | "ACT"
  | "NT";

export const AUSTRALIAN_STATES: ReadonlyArray<AustralianState> = [
  "NSW",
  "VIC",
  "QLD",
  "WA",
  "SA",
  "TAS",
  "ACT",
  "NT",
];

/** Full address shape, used on every record type. */
export interface Address {
  street: string;
  suburb: string;
  state: AustralianState;
  postcode: string;
  /** Defaults to "Australia". Present on every record. */
  country: string;
}

/**
 * Physical operational state. Applies to PCOM, ACCO, AFCO, and BRCH.
 * Renamed from legacy values: "Non-operational" -> "Inactive", "Closed" -> "Decommissioned".
 */
export type OperationalStatus = "Operational" | "Inactive" | "Decommissioned";

export const OPERATIONAL_STATUSES: ReadonlyArray<OperationalStatus> = [
  "Operational",
  "Inactive",
  "Decommissioned",
];

/**
 * Regulatory state. Stored as the ACCO's accreditation status; inherited by its BRCHes
 * as a derived complianceStatus.
 */
export type ComplianceStatus =
  | "Accredited"
  | "Suspended"
  | "Lapsed"
  | "Revoked"
  | "Not Accredited";

export const COMPLIANCE_STATUSES: ReadonlyArray<ComplianceStatus> = [
  "Accredited",
  "Suspended",
  "Lapsed",
  "Revoked",
  "Not Accredited",
];

/**
 * Discriminator for any record's tier and record type. Used at the Account level
 * (PCOM / ACCO / AFCO) and at Tier 3 (BRCH).
 */
export type RecordType = "PCOM" | "ACCO" | "AFCO" | "BRCH";

/**
 * "Type" on a Tier 2 Account. A single Account can carry one or both.
 * Always derived from relationships, never stored as a flag.
 *   - "A" => Accredited (active accreditation)
 *   - "B" => Affiliated (one or more active contract junctions)
 */
export type Tier2Type = "A" | "B";

/** ISO 8601 date string, e.g. "2025-09-15". Kept as string for prototype data ergonomics. */
export type DateString = string;
