/**
 * Data loaders.
 *
 * All six JSON files in /data are imported at build time by Vite. The raw
 * imports are typed as `unknown` and cast to the schema types via the loader
 * functions below. This is a prototype convenience: a real backend would
 * fetch + validate (e.g. via Zod).
 */

import accountsJson from "../../data/accounts.json";
import sitesJson from "../../data/sites.json";
import contactsJson from "../../data/contacts.json";
import relationsJson from "../../data/account_contact_relations.json";
import contractsJson from "../../data/contracts.json";
import submissionsJson from "../../data/submissions.json";

import type {
  Account,
  AccreditedCompany,
  AccountContactRelation,
  AffiliatedPartner,
  Contact,
  Contract,
  ParentCompany,
  Site,
  Submission,
} from "@/types";

export const accounts = accountsJson as unknown as Account[];
export const sites = sitesJson as unknown as Site[];
export const contacts = contactsJson as unknown as Contact[];
export const relations = relationsJson as unknown as AccountContactRelation[];
export const contracts = contractsJson as unknown as Contract[];
export const submissions = submissionsJson as unknown as Submission[];

// --- Selectors ---------------------------------------------------------------

/** All Parent Company accounts that a user could plausibly switch into. */
export function listSwitchablePcoms(): ParentCompany[] {
  return accounts.filter(
    (a): a is ParentCompany =>
      a.recordType === "PCOM" && !a.pcom_id.startsWith("PCOM-09"),
  );
}

/** Find an account by any of its identifiers. */
export function findAccountById(id: string): Account | undefined {
  return accounts.find(
    (a) =>
      ("pcom_id" in a && a.pcom_id === id) ||
      ("acco_id" in a && a.acco_id === id) ||
      ("afco_id" in a && a.afco_id === id),
  );
}

/** Find a submission by its prefixed ID. */
export function findSubmissionById(id: string) {
  return submissions.find((s) => s.submission_id === id);
}

/**
 * Find an account by name and recordType. Used to detect "Also Affiliated"
 * cases: an ACCO whose real-world identity ALSO appears as an AFCO under
 * a different PCOM. Name matching is case-insensitive.
 */
export function findAccountByName(
  name: string,
  recordType: "PCOM" | "ACCO" | "AFCO",
): Account | undefined {
  const lower = name.toLowerCase();
  return accounts.find(
    (a) => a.recordType === recordType && a.name.toLowerCase() === lower,
  );
}

/** Sites under a given ACCO. */
export function listSitesForAcco(accoId: string): Site[] {
  return sites.filter((s) => s.parent_acco_id === accoId);
}

/** ACCOs under a given PCOM. */
export function listAccosForPcom(pcomId: string): AccreditedCompany[] {
  return accounts.filter(
    (a): a is AccreditedCompany =>
      a.recordType === "ACCO" && a.parent_pcom_id === pcomId,
  );
}

/** Contracts where a given PCOM's ACCOs partner with AFCOs. */
export function listContractsForPcom(pcomId: string): Contract[] {
  const accoIds = new Set(listAccosForPcom(pcomId).map((a) => a.acco_id));
  return contracts.filter((c) => accoIds.has(c.acco_account_id));
}

/** AFCOs that have at least one active contract with one of a PCOM's ACCOs. */
export function listAffiliatedPartnersForPcom(
  pcomId: string,
): AffiliatedPartner[] {
  const partnerAfcoIds = new Set(
    listContractsForPcom(pcomId)
      .filter((c) => c.status === "Active")
      .map((c) => c.afco_account_id),
  );
  return accounts.filter(
    (a): a is AffiliatedPartner =>
      a.recordType === "AFCO" && partnerAfcoIds.has(a.afco_id),
  );
}

/** Relations for a given account. */
export function listRelationsForAccount(
  accountId: string,
): AccountContactRelation[] {
  return relations.filter((r) => r.account_id === accountId);
}

/** Relations for a given contact. */
export function listRelationsForContact(
  contactId: string,
): AccountContactRelation[] {
  return relations.filter((r) => r.contact_id === contactId);
}

/**
 * The single relation row flagged as is_primary_employer for a contact.
 * Returns undefined if none is flagged (which should not occur in practice).
 */
export function getPrimaryEmployerRelation(
  contactId: string,
): AccountContactRelation | undefined {
  return relations.find(
    (r) => r.contact_id === contactId && r.is_primary_employer,
  );
}

/**
 * Contacts that have at least one relation to an account in the current PCOM's
 * tree (the PCOM itself, its ACCOs, or its sites).
 */
export function listContactsForPcom(pcomId: string): Contact[] {
  const owned = new Set<string>([pcomId]);
  for (const a of listAccosForPcom(pcomId)) {
    owned.add(a.acco_id);
    for (const s of listSitesForAcco(a.acco_id)) owned.add(s.brch_id);
  }
  const contactIds = new Set(
    relations
      .filter((r) => owned.has(r.account_id))
      .map((r) => r.contact_id),
  );
  return contacts.filter((c) => contactIds.has(c.contact_id));
}

/** Submissions within a PCOM (recursively across that PCOM's ACCOs and BRCHes). */
export function listSubmissionsForPcom(pcomId: string): Submission[] {
  const accoIds = new Set(listAccosForPcom(pcomId).map((a) => a.acco_id));
  const brchIds = new Set(
    [...accoIds].flatMap((id) => listSitesForAcco(id).map((s) => s.brch_id)),
  );
  return submissions.filter(
    (s) =>
      (s.scope_type === "PCOM" && s.scope_id === pcomId) ||
      (s.scope_type === "ACCO" && accoIds.has(s.scope_id)) ||
      (s.scope_type === "BRCH" && brchIds.has(s.scope_id)),
  );
}

/** Submissions scoped to a single ACCO (and its sites). */
export function listSubmissionsForAcco(accoId: string): Submission[] {
  const brchIds = new Set(listSitesForAcco(accoId).map((s) => s.brch_id));
  return submissions.filter(
    (s) =>
      (s.scope_type === "ACCO" && s.scope_id === accoId) ||
      (s.scope_type === "BRCH" && brchIds.has(s.scope_id)),
  );
}

/** Submissions scoped to a single site. */
export function listSubmissionsForBrch(brchId: string): Submission[] {
  return submissions.filter(
    (s) => s.scope_type === "BRCH" && s.scope_id === brchId,
  );
}

/** All sites under a given PCOM (transitively via its ACCOs). */
export function listSitesForPcom(pcomId: string): Site[] {
  const accoIds = new Set(listAccosForPcom(pcomId).map((a) => a.acco_id));
  return sites.filter((s) => accoIds.has(s.parent_acco_id));
}

/** Submissions filed by a given contact. */
export function listSubmissionsByContact(contactId: string): Submission[] {
  return submissions.filter((s) => s.submitted_by_contact_id === contactId);
}

/** Find a site by its brch_id. */
export function findSiteById(brchId: string): Site | undefined {
  return sites.find((s) => s.brch_id === brchId);
}

/** Find a contact by its contact_id. */
export function findContactById(contactId: string) {
  return contacts.find((c) => c.contact_id === contactId);
}

/**
 * Contracts where a given AFCO is the affiliated party, scoped to the
 * ACCOs of a particular PCOM (the current user's PCOM). Used in the
 * Affiliated tab of the Companies list and in the AFCO detail page's
 * "Contracts with us" panel.
 */
export function listContractsForAfcoUnderPcom(
  afcoId: string,
  pcomId: string,
): Contract[] {
  const accoIds = new Set(listAccosForPcom(pcomId).map((a) => a.acco_id));
  return contracts.filter(
    (c) =>
      c.afco_account_id === afcoId &&
      accoIds.has(c.acco_account_id) &&
      c.status === "Active",
  );
}

/**
 * Contracts attached to a specific ACCO, paired with the AFCO it partners with.
 * Used in the ACCO detail page's "Affiliated Partners" inner tab.
 */
export function listContractsForAcco(accoId: string): Contract[] {
  return contracts.filter((c) => c.acco_account_id === accoId);
}
