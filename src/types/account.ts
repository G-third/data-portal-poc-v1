/**
 * Account discriminated union: PCOM, ACCO, AFCO.
 *
 * A single real-world Tier 2 company occupies one Account record. If that
 * company is both accredited under its own PCOM and affiliated to another
 * ACCO via a contract, the Account carries both `acco_id` and `afco_id` and
 * the discriminator is "ACCO" (Type A takes precedence at the record-type
 * level; Type B is expressed via the optional `afco_id` and the derived
 * `derivedTypes` field at read time).
 */

import type {
  Address,
  ComplianceStatus,
  DateString,
  OperationalStatus,
  Tier2Type,
} from "./common";

/** Tier 1: Parent Company. Always parent of Tier 2 records. */
export interface ParentCompany {
  recordType: "PCOM";
  pcom_id: string; // e.g. "PCOM-00001"
  name: string;
  description?: string;
  abn?: string;
  acn?: string;
  business_contact?: string;
  emergency_contact?: string;
  email?: string;
  website?: string;
  address: Address;
  operationalStatus: OperationalStatus;
}

/** Tier 2 Type A: Accredited Company. May also carry Type B (afco_id present). */
export interface AccreditedCompany {
  recordType: "ACCO";
  acco_id: string; // e.g. "ACCO-00010". Persistent and unique. Reused on re-accreditation.
  /** Present if this record also carries Type B (affiliated). */
  afco_id?: string;
  parent_pcom_id: string;
  name: string;
  description?: string;
  abn?: string;
  acn?: string;
  business_contact?: string;
  emergency_contact?: string;
  email?: string;
  website?: string;
  address: Address;
  operationalStatus: OperationalStatus;
  /** The state of this ACCO's Type A classification. Drives BRCH complianceStatus. */
  accreditationStatus: ComplianceStatus;
  /** 1 to 5 stars; outcome of Quality Reports. */
  rating: number;
}

/**
 * Tier 2 Type B only: Affiliated Partner with no current accreditation.
 * Same Account would become an AccreditedCompany if Type A is granted.
 */
export interface AffiliatedPartner {
  recordType: "AFCO";
  afco_id: string; // e.g. "AFCO-00100". Persistent and unique.
  parent_pcom_id: string;
  name: string;
  /**
   * Minimal info because NBIR does not regulate AFCO records.
   * Populated more richly only if the Account also carries Type A.
   */
  description?: string;
  abn?: string;
  acn?: string;
  business_contact?: string;
  emergency_contact?: string;
  email?: string;
  website?: string;
  address: Address;
  operationalStatus: OperationalStatus;
}

/** Any Account record. Discriminate on `recordType`. */
export type Account = ParentCompany | AccreditedCompany | AffiliatedPartner;

/** Type guards. */
export function isPCOM(account: Account): account is ParentCompany {
  return account.recordType === "PCOM";
}

export function isACCO(account: Account): account is AccreditedCompany {
  return account.recordType === "ACCO";
}

export function isAFCO(account: Account): account is AffiliatedPartner {
  return account.recordType === "AFCO";
}

/**
 * Compute derived Types for an Account, given the relationship state. Type A is
 * present if the record carries an active accreditation. Type B is present if
 * at least one active contract junction with an ACCO exists. Both can be true.
 *
 * Pass the relevant flags from a selector at read time; this function does no
 * data fetching.
 */
export function derivedTypes(args: {
  hasActiveAccreditation: boolean;
  hasActiveContracts: boolean;
}): ReadonlyArray<Tier2Type> {
  const types: Tier2Type[] = [];
  if (args.hasActiveAccreditation) types.push("A");
  if (args.hasActiveContracts) types.push("B");
  return types;
}

/** Helper: convert a derived Type to its UI label. Never "A" or "B" in the UI. */
export function tier2TypeLabel(t: Tier2Type): "Accredited" | "Affiliated" {
  return t === "A" ? "Accredited" : "Affiliated";
}

/**
 * Account-Account relationship (the AFCO ↔ ACCO contract).
 * Lives in contracts.json.
 *
 * The existence of at least one contract row with `end_date` null and `status: "Active"`
 * on a given AFCO is what gives that Account Type B.
 */
export interface Contract {
  contract_id: string;
  /** The Tier 2 Account acting in its Type-B capacity (the AFCO). */
  afco_account_id: string;
  /** The Tier 2 Account acting in its Type-A capacity (the ACCO partner). */
  acco_account_id: string;
  start_date: DateString;
  end_date: DateString | null;
  status: "Active" | "Expired" | "Terminated";
  /** Optional free-text. */
  notes?: string;
}
