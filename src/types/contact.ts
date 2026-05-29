/**
 * Contact + AccountContactRelation.
 *
 * Contacts are many-to-many with Accounts. Each (contact, account) tuple lives
 * in account_contact_relations.json with its own operational_role and
 * compliance_designations.
 */

import type { DateString } from "./common";

/**
 * Locked compliance designations vocabulary. NBIR-defined, multi-select per
 * association. Note: GPMS was removed at user request, do not reintroduce.
 */
export type ComplianceDesignation =
  | "Primary contact"
  | "Account administrator"
  | "Owner";

export const COMPLIANCE_DESIGNATIONS: ReadonlyArray<ComplianceDesignation> = [
  "Primary contact",
  "Account administrator",
  "Owner",
];

export interface Contact {
  contact_id: string; // e.g. "CRL-10001"
  /** Personal details. */
  title?: string;
  firstName: string;
  lastName: string;
  preferredName?: string;
  nameEffectiveDate?: DateString;
  dateOfBirth?: DateString;

  /** Communication details. */
  email?: string;
  primary_phone?: string;
  portalUserNotificationEmail?: string;

  /** Discontinuation. When set, the contact is no longer active. */
  discontinued?: {
    continuingContact: "Yes" | "No";
    reasonForDiscontinuing: string;
    dateDiscontinued: DateString;
    detailsOfApproval?: string;
  };
}

/**
 * Account-Contact junction. One row per (contact, account) tuple.
 *
 * Integrity rules:
 *   - At most one row per account_id may have "Primary Contact" in
 *     compliance_designations.
 *   - At most one row per contact_id may have is_primary_employer === true.
 *   - When an ended relationship persists historically, end_date is populated;
 *     the row stays visible in audit views.
 */
export interface AccountContactRelation {
  contact_id: string;
  /** Any Tier 1/2/3 ID: PCOM-*, ACCO-*, AFCO-*, BRCHO-*. */
  account_id: string;
  /** The contact's job position at this entity. */
  operational_role: string;
  /** NBIR-defined regulatory functions at this entity. May be empty. */
  compliance_designations: ComplianceDesignation[];
  /** True for the contact's "home" employing entity. One per contact. */
  is_primary_employer: boolean;
  start_date: DateString;
  /** Null while active. */
  end_date: DateString | null;
}

export function isDiscontinued(contact: Contact): boolean {
  return contact.discontinued !== undefined;
}

export function isActiveRelation(relation: AccountContactRelation): boolean {
  return relation.end_date === null;
}
