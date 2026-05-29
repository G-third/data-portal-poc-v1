/**
 * Tier 3: Site / Branch (BRCH).
 *
 * Only exists when the parent Tier 2 Account carries Type A.
 * `operationalStatus` is stored on the BRCH; `complianceStatus` is derived
 * from the parent ACCO's accreditation state at read time (selector pattern).
 */

import type { Address, ComplianceStatus, OperationalStatus } from "./common";

export interface Site {
  recordType: "BRCH";
  brch_id: string; // e.g. "BRCHO-00120"
  /** ACCO this site belongs to. */
  parent_acco_id: string;
  name: string;
  description?: string;
  address: Address;
  business_contact?: string;
  alternate_phone?: string;
  emergency_contact?: string;
  email?: string;
  website?: string;
  /** Free-text or controlled vocabulary later (e.g. "Certified Works Yard"). */
  account_type?: string;
  /** Internal asset transfer state. */
  asset_transfer_status?: string;

  /** Physical state of the site. Stored on the record. */
  operationalStatus: OperationalStatus;
}

/**
 * Read-time view of a Site that has had its compliance status resolved by
 * looking up the parent ACCO's accreditationStatus. Use this in UI lists.
 */
export interface SiteWithCompliance extends Site {
  complianceStatus: ComplianceStatus;
}
