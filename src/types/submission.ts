/**
 * Compliance submissions. The unit of regulatory interaction between portal
 * users and NBIR.
 *
 * A submission belongs to an entity (scope), not to a contact. The contact is
 * the submitter via submitted_by_contact_id.
 */

import type { DateString } from "./common";

/** Locked submission type identifiers and their ID prefixes. Sentence case. */
export type SubmissionType =
  | "New company accreditation"
  | "Accreditation renewal"
  | "Determination"
  | "Financial report"
  | "Quality report"
  | "Funding request"
  | "Ratings challenge"
  | "Compliance action response";

export const SUBMISSION_TYPES: ReadonlyArray<SubmissionType> = [
  "New company accreditation",
  "Accreditation renewal",
  "Determination",
  "Financial report",
  "Quality report",
  "Funding request",
  "Ratings challenge",
  "Compliance action response",
];

/** Submission ID prefix per type. */
export const SUBMISSION_PREFIX: Record<SubmissionType, string> = {
  "New company accreditation": "NCA-",
  "Accreditation renewal": "AR-",
  Determination: "D-",
  "Financial report": "FR-",
  "Quality report": "QR-",
  "Funding request": "FU-",
  "Ratings challenge": "RC-",
  "Compliance action response": "CA-",
};

/**
 * URL slug per submission type. Used in route paths like
 * `/compliance/new/quality-report/ACCO-00010`.
 */
export function submissionTypeToSlug(type: SubmissionType): string {
  return type.toLowerCase().replace(/\s+/g, "-");
}

/** Reverse lookup. Returns undefined when the slug does not match any type. */
export function slugToSubmissionType(slug: string): SubmissionType | undefined {
  return SUBMISSION_TYPES.find((t) => submissionTypeToSlug(t) === slug);
}

/** Six lifecycle states. Sentence case. Retires the original legacy "Pending". */
export type SubmissionStatus =
  | "Submitted"
  | "Under review"
  | "Action required"
  | "Returned for correction"
  | "Approved"
  | "Closed";

export const SUBMISSION_STATUSES: ReadonlyArray<SubmissionStatus> = [
  "Submitted",
  "Under review",
  "Action required",
  "Returned for correction",
  "Approved",
  "Closed",
];

/** Submission scope: which tier the submission was filed at. */
export type SubmissionScope = "PCOM" | "ACCO" | "BRCH";

export interface Submission {
  /** Prefixed ID, e.g. "QR-2025-0089". */
  submission_id: string;
  submission_type: SubmissionType;
  subject: string;

  /** Scope discriminator + the actual entity ID. */
  scope_type: SubmissionScope;
  scope_id: string;

  /** The contact who filed the submission. */
  submitted_by_contact_id: string;

  date_submitted: DateString;
  last_updated: DateString;
  status: SubmissionStatus;

  /** Populated only when status is Action Required or Returned for Correction. */
  next_action_due: DateString | null;

  /**
   * Populated only on Ratings Challenge records, pointing back to the originating
   * Quality Report whose outcome is being challenged.
   */
  related_submission_id: string | null;
}

/**
 * Card visibility rule: which submission types are valid for a given scope.
 * Does NOT include the AR state-gating rule, which is layered on top.
 */
export function visibleSubmissionTypesForScope(
  scope: SubmissionScope,
  hasSiteSelected: boolean,
): ReadonlyArray<SubmissionType> {
  if (scope === "PCOM") {
    return ["New company accreditation", "Determination", "Financial report"];
  }
  if (scope === "ACCO" && !hasSiteSelected) {
    return [
      "Financial report",
      "Quality report",
      "Accreditation renewal", // state-gated, see isAccreditationRenewalCardEnabled
    ];
  }
  if (scope === "ACCO" && hasSiteSelected) {
    // Site is selected under an ACCO; effective scope is BRCH.
    return ["Quality report", "Funding request"];
  }
  if (scope === "BRCH") {
    return ["Quality report", "Funding request"];
  }
  return [];
}

/**
 * Accreditation Renewal card is state-gated on the selected ACCO. Hidden when
 * the ACCO is currently Accredited (renewal not needed) or Not Accredited
 * (use New Company Accreditation instead).
 */
export function isAccreditationRenewalCardEnabled(
  accreditationStatus:
    | "Accredited"
    | "Suspended"
    | "Lapsed"
    | "Revoked"
    | "Not Accredited",
): boolean {
  return (
    accreditationStatus === "Suspended" ||
    accreditationStatus === "Lapsed" ||
    accreditationStatus === "Revoked"
  );
}
