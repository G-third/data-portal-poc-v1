#!/usr/bin/env node
/**
 * scripts/migrate-data.mjs
 *
 * One-shot migration from the legacy `data/*.json` files into the six
 * normalised collections required by the v2 schema:
 *
 *   accounts.json
 *   sites.json
 *   contacts.json
 *   account_contact_relations.json
 *   contracts.json
 *   submissions.json
 *
 * Pragmatic decisions (documented inline below):
 *   - Each AFCO entry in the legacy data becomes its own Account record with
 *     a synthetic parent PCOM (one PCOM per unique AFCO company name). We do
 *     not attempt to merge AFCOs that happen to share a name with an ACCO
 *     elsewhere. The TypeScript model still supports Type A+B; manual seeding
 *     can come later.
 *   - AFCO ids are renumbered GLOBALLY by first-appearance order under
 *     PCOM-00001. PCOM-00001's AFCO ids (00100-00106) are preserved so the
 *     existing contacts data continues to resolve. Collisions in the source
 *     (same id, different company under different PCOM) are de-collided.
 *   - Each AFCO appearance in a PCOM's `affiliated_companies` array becomes
 *     one contract row. Contracts pair the AFCO Account with the FIRST ACCO
 *     of that PCOM (a pragmatic default; the locked model permits multi-ACCO
 *     partnerships but we are not inventing details here).
 *   - Sites get a full address. The street is generated deterministically
 *     from a hash of the brch_id so re-runs are reproducible.
 *   - 20 mock submissions are seeded for PCOM-00001 per the locked plan,
 *     state-driven to reflect the NCS (ACCO-00015) Lapsed accreditation,
 *     the Decommissioned BRCH (BRCHO-00127), and the Inactive BRCH
 *     (BRCHO-00123).
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, "..");
const dataDir = join(projectRoot, "data");

const readJSON = (name) =>
  JSON.parse(readFileSync(join(dataDir, name), "utf8"));
const writeJSON = (name, value) =>
  writeFileSync(join(dataDir, name), JSON.stringify(value, null, 2) + "\n");

// -----------------------------------------------------------------------------
// Static lookup tables

/**
 * Australian postcode-ish defaults per state. Used when synthesising addresses.
 * Not strictly real; just realistic-shaped strings tied to the locked AustralianState union.
 */
const STATE_POSTCODE_BASE = {
  NSW: 2000,
  VIC: 3000,
  QLD: 4000,
  WA: 6000,
  SA: 5000,
  TAS: 7000,
  ACT: 2600,
  NT: 800,
};

const STATE_CITY_DEFAULT = {
  NSW: "Sydney",
  VIC: "Melbourne",
  QLD: "Brisbane",
  WA: "Perth",
  SA: "Adelaide",
  TAS: "Hobart",
  ACT: "Canberra",
  NT: "Darwin",
};

const STREET_TYPES = [
  "Street",
  "Road",
  "Avenue",
  "Boulevard",
  "Lane",
  "Place",
  "Drive",
  "Way",
  "Crescent",
  "Parade",
];

const STREET_NAMES = [
  "George",
  "Macquarie",
  "King",
  "Pitt",
  "Sussex",
  "Bourke",
  "Collins",
  "Flinders",
  "Spencer",
  "Edward",
  "Wentworth",
  "Murray",
  "Stirling",
  "Hindley",
  "Adelaide",
  "Elizabeth",
  "Albert",
  "Victoria",
  "Kingsford",
  "Mitchell",
  "Phillip",
  "York",
  "Castlereagh",
  "Goulburn",
  "Liverpool",
];

/**
 * Deterministic small hash of a string. Used to pick reproducible street numbers
 * and street names so re-running the migration produces identical output.
 */
function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pick(arr, key) {
  return arr[hashString(key) % arr.length];
}

function makeAddress(state, suburb, idForHash) {
  const stateUpper = state in STATE_POSTCODE_BASE ? state : "NSW";
  const hash = hashString(idForHash);
  const streetNumber = (hash % 900) + 1;
  const streetName = pick(STREET_NAMES, idForHash);
  const streetType = pick(STREET_TYPES, idForHash + ":type");
  const postcodeOffset = hash % 900;
  const postcode = String(
    STATE_POSTCODE_BASE[stateUpper] + postcodeOffset,
  ).padStart(4, "0");
  return {
    street: `${streetNumber} ${streetName} ${streetType}`,
    suburb: suburb || STATE_CITY_DEFAULT[stateUpper],
    state: stateUpper,
    postcode,
    country: "Australia",
  };
}

/**
 * Status renames from legacy values to the locked vocabulary.
 */
function renameOperationalStatus(legacy) {
  switch (legacy) {
    case "Non-operational":
      return "Inactive";
    case "Closed":
      return "Decommissioned";
    case "Operational":
    case "Inactive":
    case "Decommissioned":
      return legacy;
    default:
      return "Operational";
  }
}

// -----------------------------------------------------------------------------
// Read legacy data

const legacyCompanies = readJSON("fictitious-companies.json");
const legacyAccoDetails = readJSON("accredited-company-details.json");
const legacyAfcoDetails = readJSON("affiliated-company-details.json");
const legacySiteDetails = readJSON("sites-details.json");
const legacyContacts = readJSON("fictitious-contacts-PCOM-00001.json");

const accoDetailsById = new Map(
  legacyAccoDetails.details.map((d) => [d.acco_id, d]),
);
const afcoDetailsById = new Map(
  legacyAfcoDetails.details.map((d) => [d.afco_id, d]),
);
const siteDetailsById = new Map(
  legacySiteDetails.details.map((d) => [d.brch_id, d]),
);

// -----------------------------------------------------------------------------
// Pass 1: synthesise PCOM addresses + build AFCO global registry

/**
 * AFCO global registry, keyed by lowercase company name. The first time we
 * encounter "AusBuild Marine" (which is under PCOM-00001 in the source, with
 * afco_id AFCO-00100) we lock that as its canonical id so the existing
 * PCOM-00001 contacts data continues to resolve.
 */
const afcoByName = new Map();
let nextAfcoNumber = null; // determined after the first PCOM's pass

for (const pcom of legacyCompanies.parent_companies) {
  for (const af of pcom.affiliated_companies || []) {
    const nameKey = af.name.toLowerCase();
    if (!afcoByName.has(nameKey)) {
      // First sighting. For PCOM-00001's entries, keep the source afco_id.
      if (pcom.pcom_id === "PCOM-00001") {
        afcoByName.set(nameKey, {
          afco_id: af.afco_id,
          name: af.name,
          operationalStatus: renameOperationalStatus(af.operationalStatus),
        });
      } else {
        // Sighted first under another PCOM. Allocate a fresh number above
        // the PCOM-00001 ceiling so we don't collide with reserved ids.
        if (nextAfcoNumber === null) {
          // After processing PCOM-00001's afco list this stays null until we
          // need it. Start at 00200 to leave headroom above PCOM-00001's max.
          nextAfcoNumber = 200;
        }
        const id = `AFCO-${String(nextAfcoNumber).padStart(5, "0")}`;
        nextAfcoNumber++;
        afcoByName.set(nameKey, {
          afco_id: id,
          name: af.name,
          operationalStatus: renameOperationalStatus(af.operationalStatus),
        });
      }
    } else {
      // Re-sighting under a different PCOM. If the existing entry is from
      // PCOM-00001, the id stays. Otherwise, no change.
    }
  }
}

// -----------------------------------------------------------------------------
// Build accounts.json

const accounts = [];

// PCOM records from the source.
for (const pcom of legacyCompanies.parent_companies) {
  accounts.push({
    recordType: "PCOM",
    pcom_id: pcom.pcom_id,
    name: pcom.parent_company,
    description: `${pcom.parent_company} is the corporate parent for a group of accredited operating companies regulated by the National Built Infrastructure Regulator.`,
    abn: `${(hashString(pcom.pcom_id) % 90) + 10} ${String(hashString(pcom.pcom_id) % 999).padStart(3, "0")} ${String(hashString(pcom.pcom_id + "b") % 999).padStart(3, "0")} ${String(hashString(pcom.pcom_id + "c") % 999).padStart(3, "0")}`,
    acn: `${String(hashString(pcom.pcom_id + "a") % 999).padStart(3, "0")} ${String(hashString(pcom.pcom_id + "b") % 999).padStart(3, "0")} ${String(hashString(pcom.pcom_id + "c") % 999).padStart(3, "0")}`,
    business_contact: `(02) ${String(8000 + (hashString(pcom.pcom_id) % 1999))} ${String(hashString(pcom.pcom_id + "p") % 9999).padStart(4, "0")}`,
    emergency_contact: `04${String(hashString(pcom.pcom_id + "e") % 100000000).padStart(8, "0")}`,
    email: `contact@${pcom.parent_company.toLowerCase().replace(/[^a-z0-9]+/g, "")}.com.au`,
    website: `${pcom.parent_company.toLowerCase().replace(/[^a-z0-9]+/g, "")}.com.au`,
    address: makeAddress("NSW", "Sydney", pcom.pcom_id),
    operationalStatus: renameOperationalStatus(pcom.operationalStatus),
  });
}

// ACCO records. parent_pcom_id derived from the legacy nesting.
for (const pcom of legacyCompanies.parent_companies) {
  for (const acco of pcom.accredited_companies || []) {
    const details = accoDetailsById.get(acco.acco_id) || {};
    // Pick a state-suburb pair from the ACCO's first branch if any, else default.
    const firstBranch = (acco.company_branches || [])[0];
    const state = firstBranch?.location?.state || "NSW";
    const suburb =
      firstBranch?.location?.suburb || STATE_CITY_DEFAULT[state] || "Sydney";
    accounts.push({
      recordType: "ACCO",
      acco_id: acco.acco_id,
      parent_pcom_id: pcom.pcom_id,
      name: acco.name,
      description:
        details.description ||
        `${acco.name} is an accredited operating company under ${pcom.parent_company}.`,
      abn: details.abn,
      acn: details.acn,
      business_contact: details.business_contact,
      emergency_contact: details.emergency_contact,
      email:
        details.email ||
        `contact@${acco.name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.com.au`,
      website:
        details.website ||
        `${acco.name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.com.au`,
      address: makeAddress(state, suburb, acco.acco_id),
      operationalStatus: renameOperationalStatus(acco.operationalStatus),
      accreditationStatus:
        acco.accreditationStatus === "Expired"
          ? "Lapsed"
          : acco.accreditationStatus || "Accredited",
      rating: acco.rating ?? 3,
    });
  }
}

// AFCO Accounts (one per unique name) + their synthetic parent PCOMs.
// Synthetic PCOMs use ids PCOM-09xxx so they don't collide with real ones.
const syntheticPcoms = new Map(); // afco name -> synthetic pcom id
let nextSyntheticPcomNumber = 9000;
for (const { afco_id, name, operationalStatus } of afcoByName.values()) {
  const syntheticPcomId = `PCOM-${String(nextSyntheticPcomNumber).padStart(5, "0")}`;
  nextSyntheticPcomNumber++;
  syntheticPcoms.set(name.toLowerCase(), syntheticPcomId);

  // Synthetic PCOM record (the AFCO's own corporate parent).
  accounts.push({
    recordType: "PCOM",
    pcom_id: syntheticPcomId,
    name: `${name} Group`,
    description: `Corporate parent of ${name}.`,
    address: makeAddress("VIC", "Melbourne", syntheticPcomId),
    operationalStatus: "Operational",
  });

  // The AFCO record itself. Carry richer fields if affiliated-company-details has them.
  const details = afcoDetailsById.get(afco_id) || {};
  accounts.push({
    recordType: "AFCO",
    afco_id,
    parent_pcom_id: syntheticPcomId,
    name,
    description: details.description,
    abn: details.abn,
    acn: details.acn,
    business_contact: details.business_contact,
    emergency_contact: details.emergency_contact,
    email:
      details.email ||
      `contact@${name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.com.au`,
    website:
      details.website ||
      `${name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.com.au`,
    address: makeAddress("NSW", "Sydney", afco_id),
    operationalStatus,
  });
}

writeJSON("accounts.json", accounts);

// -----------------------------------------------------------------------------
// Build sites.json

const sites = [];
for (const pcom of legacyCompanies.parent_companies) {
  for (const acco of pcom.accredited_companies || []) {
    for (const branch of acco.company_branches || []) {
      const details = siteDetailsById.get(branch.brch_id) || {};
      const state = branch.location?.state || "NSW";
      const suburb =
        branch.location?.suburb || STATE_CITY_DEFAULT[state] || "Sydney";
      sites.push({
        recordType: "BRCH",
        brch_id: branch.brch_id,
        parent_acco_id: acco.acco_id,
        name: branch.name,
        description: details.description,
        address: makeAddress(state, suburb, branch.brch_id),
        business_contact: details.business_contact,
        alternate_phone: details.alternate_phone,
        emergency_contact: details.emergency_contact,
        email: details.email,
        website: details.website,
        account_type: details.account_type,
        asset_transfer_status: details.asset_transfer_status,
        operationalStatus: renameOperationalStatus(branch.operationalStatus),
      });
    }
  }
}

writeJSON("sites.json", sites);

// -----------------------------------------------------------------------------
// Build contracts.json

/**
 * For each AFCO appearance under a PCOM in the legacy data, create one
 * contract row pairing the (canonical) AFCO Account with the FIRST ACCO of
 * that PCOM. This is a deliberate prototype simplification.
 *
 * Real contracts would be (AFCO, ACCO, contract metadata). We have no source
 * pairing information, so we pick the first ACCO as a stable default.
 */
const contracts = [];
let nextContractNumber = 1;

for (const pcom of legacyCompanies.parent_companies) {
  const firstAcco = (pcom.accredited_companies || [])[0];
  if (!firstAcco) continue;
  for (const af of pcom.affiliated_companies || []) {
    const canonical = afcoByName.get(af.name.toLowerCase());
    if (!canonical) continue;
    // Stable contract id derived from inputs so re-runs match.
    const seed = `${canonical.afco_id}:${firstAcco.acco_id}:${pcom.pcom_id}`;
    const startYear = 2022 + (hashString(seed) % 3); // 2022..2024
    const startMonth = ((hashString(seed + "m") % 12) + 1)
      .toString()
      .padStart(2, "0");
    const startDay = ((hashString(seed + "d") % 28) + 1)
      .toString()
      .padStart(2, "0");
    contracts.push({
      contract_id: `CONTRACT-${String(nextContractNumber).padStart(5, "0")}`,
      afco_account_id: canonical.afco_id,
      acco_account_id: firstAcco.acco_id,
      start_date: `${startYear}-${startMonth}-${startDay}`,
      end_date: null,
      status: "Active",
      notes: `Affiliation contract between ${canonical.name} and ${firstAcco.name}.`,
    });
    nextContractNumber++;
  }
}

writeJSON("contracts.json", contracts);

// -----------------------------------------------------------------------------
// Build contacts.json + account_contact_relations.json

/**
 * Map legacy "contact_purpose" + "contact_record_type" onto our locked
 * compliance_designations vocabulary. Values outside the vocabulary
 * (Secondary Contact, Governance Contact, Finance Contact, Administration
 * Contact, Compliance Contact) are dropped here; if you want to surface
 * them as separate UI chips later, they belong as a *different* concept
 * (functional tags), not as compliance designations.
 */
function deriveComplianceDesignations(legacy) {
  const designations = new Set();
  const recordType = legacy.contact_record_type;
  const purpose = legacy.contact_purpose || "";

  if (recordType === "Owner") designations.add("Owner");
  if (recordType === "Administrator") designations.add("Account Administrator");

  // The legacy "contact_purpose" string is comma-separated.
  for (const tok of purpose.split(",").map((s) => s.trim())) {
    if (tok === "Primary Contact") designations.add("Primary Contact");
  }

  return Array.from(designations);
}

function parseLegacyDate(s) {
  if (!s) return null;
  // Legacy uses "01 Jul 2010". Convert to ISO yyyy-mm-dd.
  const months = {
    Jan: "01",
    Feb: "02",
    Mar: "03",
    Apr: "04",
    May: "05",
    Jun: "06",
    Jul: "07",
    Aug: "08",
    Sep: "09",
    Oct: "10",
    Nov: "11",
    Dec: "12",
  };
  const m = s.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
  if (!m) return null;
  return `${m[3]}-${months[m[2]]}-${m[1].padStart(2, "0")}`;
}

const contacts = [];
const seenContactIds = new Set();

const relations = [];

for (const c of legacyContacts.associated_contacts) {
  // Build the Contact record once per unique contact_id.
  if (!seenContactIds.has(c.integration_id)) {
    seenContactIds.add(c.integration_id);
    const nameParts = c.contact_details.name.split(" ");
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(" ") || firstName;
    contacts.push({
      contact_id: c.integration_id,
      firstName,
      lastName,
      email: c.contact_details.email,
      primary_phone: c.contact_details.primary_phone,
    });
  }

  // Build the relation.
  relations.push({
    contact_id: c.integration_id,
    account_id: c.associated_entity_id,
    operational_role: c.organisation_association?.position || "Staff",
    compliance_designations: deriveComplianceDesignations(c),
    is_primary_employer: true, // each contact has only one association in source data
    start_date: parseLegacyDate(c.organisation_association?.start_date) || "2022-01-01",
    end_date: null,
  });
}

writeJSON("contacts.json", contacts);
writeJSON("account_contact_relations.json", relations);

// -----------------------------------------------------------------------------
// Build submissions.json (20 mock records for PCOM-00001)

const submissions = [];

/**
 * Helper to add a submission with deterministic dates.
 */
function addSubmission({
  prefix,
  type,
  year,
  num,
  subject,
  scope_type,
  scope_id,
  submitted_by_contact_id,
  date_submitted,
  last_updated,
  status,
  next_action_due = null,
  related_submission_id = null,
}) {
  submissions.push({
    submission_id: `${prefix}-${year}-${String(num).padStart(4, "0")}`,
    submission_type: type,
    subject,
    scope_type,
    scope_id,
    submitted_by_contact_id,
    date_submitted,
    last_updated,
    status,
    next_action_due,
    related_submission_id,
  });
}

// State-driven seeds for PCOM-00001 (locked in the design grill):

// NCS (ACCO-00015) is Lapsed → in-flight AR in Action Required.
addSubmission({
  prefix: "AR",
  type: "Accreditation Renewal",
  year: 2026,
  num: 12,
  subject: "Accreditation renewal application - National Civil Surveying",
  scope_type: "ACCO",
  scope_id: "ACCO-00015",
  submitted_by_contact_id: "CRL-10030",
  date_submitted: "2026-04-12",
  last_updated: "2026-05-18",
  status: "Action Required",
  next_action_due: "2026-06-10",
});

// Decommissioned BRCH (BRCHO-00127) - historical QR closed.
addSubmission({
  prefix: "QR",
  type: "Quality Report",
  year: 2024,
  num: 41,
  subject: "Final quality report - Canberra Capital Works Site (decommissioned)",
  scope_type: "BRCH",
  scope_id: "BRCHO-00127",
  submitted_by_contact_id: "CRL-10046",
  date_submitted: "2024-09-04",
  last_updated: "2024-11-22",
  status: "Closed",
});

// Decommissioned BRCH - historical FU closed.
addSubmission({
  prefix: "FU",
  type: "Funding Request",
  year: 2024,
  num: 12,
  subject: "Site decommissioning grant - Canberra Capital Works",
  scope_type: "BRCH",
  scope_id: "BRCHO-00127",
  submitted_by_contact_id: "CRL-10047",
  date_submitted: "2024-06-15",
  last_updated: "2024-08-30",
  status: "Closed",
});

// Inactive BRCH (BRCHO-00123) - QR Returned for Correction.
addSubmission({
  prefix: "QR",
  type: "Quality Report",
  year: 2026,
  num: 56,
  subject: "Q1 2026 quality report - Pavement Depot Dandenong South (currently inactive)",
  scope_type: "BRCH",
  scope_id: "BRCHO-00123",
  submitted_by_contact_id: "CRL-10038",
  date_submitted: "2026-04-02",
  last_updated: "2026-05-20",
  status: "Returned for Correction",
  next_action_due: "2026-06-15",
});

// Ratings Challenge on a sub-5 ACCO (ACCO-00015 rating 3) tied to an originating QR.
addSubmission({
  prefix: "QR",
  type: "Quality Report",
  year: 2025,
  num: 89,
  subject: "Q4 2025 quality assessment - National Civil Surveying",
  scope_type: "ACCO",
  scope_id: "ACCO-00015",
  submitted_by_contact_id: "CRL-10030",
  date_submitted: "2025-12-01",
  last_updated: "2026-02-14",
  status: "Approved",
});
addSubmission({
  prefix: "RC",
  type: "Ratings Challenge",
  year: 2026,
  num: 3,
  subject: "Challenge to Q4 2025 quality rating outcome",
  scope_type: "ACCO",
  scope_id: "ACCO-00015",
  submitted_by_contact_id: "CRL-10029",
  date_submitted: "2026-03-05",
  last_updated: "2026-05-12",
  status: "Under Review",
  related_submission_id: "QR-2025-0089",
});

// PCOM-scope D and FR submissions.
addSubmission({
  prefix: "D",
  type: "Determination",
  year: 2026,
  num: 7,
  subject: "Determination request - cross-border material sourcing for highway upgrade",
  scope_type: "PCOM",
  scope_id: "PCOM-00001",
  submitted_by_contact_id: "CRL-10004",
  date_submitted: "2026-02-22",
  last_updated: "2026-05-15",
  status: "Under Review",
});
addSubmission({
  prefix: "FR",
  type: "Financial Report",
  year: 2025,
  num: 22,
  subject: "Annual group financial disclosure - FY2024-25",
  scope_type: "PCOM",
  scope_id: "PCOM-00001",
  submitted_by_contact_id: "CRL-10006",
  date_submitted: "2025-10-30",
  last_updated: "2026-01-14",
  status: "Approved",
});

// New Company Accreditation (in flight).
addSubmission({
  prefix: "NCA",
  type: "New Company Accreditation",
  year: 2026,
  num: 4,
  subject: "Accreditation application for new subsidiary - NIS Coastal Works",
  scope_type: "PCOM",
  scope_id: "PCOM-00001",
  submitted_by_contact_id: "CRL-10002",
  date_submitted: "2026-04-28",
  last_updated: "2026-05-19",
  status: "Submitted",
});

// NBIR-initiated Compliance Action on PCOM-00001's group, response required.
addSubmission({
  prefix: "CA",
  type: "Compliance Action Response",
  year: 2026,
  num: 19,
  subject: "Environmental impact statement requested - Brisbane Riverfront",
  scope_type: "BRCH",
  scope_id: "BRCHO-00133",
  submitted_by_contact_id: "CRL-10058",
  date_submitted: "2026-05-05",
  last_updated: "2026-05-22",
  status: "Action Required",
  next_action_due: "2026-06-30",
});

// More QRs across ACCOs and BRCHes.
addSubmission({
  prefix: "QR",
  type: "Quality Report",
  year: 2026,
  num: 18,
  subject: "Q1 2026 quality report - National Pavement Solutions",
  scope_type: "ACCO",
  scope_id: "ACCO-00010",
  submitted_by_contact_id: "CRL-10017",
  date_submitted: "2026-04-01",
  last_updated: "2026-05-10",
  status: "Under Review",
});
addSubmission({
  prefix: "QR",
  type: "Quality Report",
  year: 2026,
  num: 19,
  subject: "Q1 2026 quality report - National Rail Services",
  scope_type: "ACCO",
  scope_id: "ACCO-00011",
  submitted_by_contact_id: "CRL-10021",
  date_submitted: "2026-04-03",
  last_updated: "2026-04-22",
  status: "Approved",
});
addSubmission({
  prefix: "QR",
  type: "Quality Report",
  year: 2026,
  num: 22,
  subject: "Quality report - North Sydney pavement depot",
  scope_type: "BRCH",
  scope_id: "BRCHO-00120",
  submitted_by_contact_id: "CRL-10032",
  date_submitted: "2026-04-15",
  last_updated: "2026-05-08",
  status: "Submitted",
});
addSubmission({
  prefix: "FR",
  type: "Financial Report",
  year: 2026,
  num: 8,
  subject: "Q3 financial report - National Pavement Solutions",
  scope_type: "ACCO",
  scope_id: "ACCO-00010",
  submitted_by_contact_id: "CRL-10019",
  date_submitted: "2026-04-10",
  last_updated: "2026-05-02",
  status: "Approved",
});
addSubmission({
  prefix: "FR",
  type: "Financial Report",
  year: 2026,
  num: 9,
  subject: "Q3 financial report - National Urban Renewal",
  scope_type: "ACCO",
  scope_id: "ACCO-00012",
  submitted_by_contact_id: "CRL-10025",
  date_submitted: "2026-04-11",
  last_updated: "2026-05-04",
  status: "Closed",
});
addSubmission({
  prefix: "FU",
  type: "Funding Request",
  year: 2026,
  num: 14,
  subject: "Capital upgrade funding - Parramatta depot",
  scope_type: "BRCH",
  scope_id: "BRCHO-00121",
  submitted_by_contact_id: "CRL-10034",
  date_submitted: "2026-03-22",
  last_updated: "2026-05-01",
  status: "Under Review",
});
addSubmission({
  prefix: "CA",
  type: "Compliance Action Response",
  year: 2026,
  num: 20,
  subject: "Insurance certificate update requested - Gold Coast Regional Office",
  scope_type: "BRCH",
  scope_id: "BRCHO-00125",
  submitted_by_contact_id: "CRL-10042",
  date_submitted: "2026-05-18",
  last_updated: "2026-05-25",
  status: "Action Required",
  next_action_due: "2026-06-20",
});
addSubmission({
  prefix: "QR",
  type: "Quality Report",
  year: 2025,
  num: 102,
  subject: "Q4 2025 quality report - National Water Solutions",
  scope_type: "ACCO",
  scope_id: "ACCO-00014",
  submitted_by_contact_id: "CRL-10027",
  date_submitted: "2025-12-15",
  last_updated: "2026-03-20",
  status: "Approved",
});
addSubmission({
  prefix: "D",
  type: "Determination",
  year: 2025,
  num: 11,
  subject: "Determination - asset transfer treatment for Wollongong asphalt plant",
  scope_type: "PCOM",
  scope_id: "PCOM-00001",
  submitted_by_contact_id: "CRL-10005",
  date_submitted: "2025-11-05",
  last_updated: "2026-02-28",
  status: "Closed",
});
addSubmission({
  prefix: "QR",
  type: "Quality Report",
  year: 2025,
  num: 67,
  subject: "Q2 quality report - National Rail Services",
  scope_type: "ACCO",
  scope_id: "ACCO-00011",
  submitted_by_contact_id: "CRL-10021",
  date_submitted: "2025-07-15",
  last_updated: "2025-09-30",
  status: "Closed",
});

// Sort submissions by last_updated descending so the "most recent first" rule
// in the locked design is reflected at file order too.
submissions.sort((a, b) => (a.last_updated < b.last_updated ? 1 : -1));

writeJSON("submissions.json", submissions);

// -----------------------------------------------------------------------------
// Done. Print a brief summary.

console.log("Migration complete.");
console.log(`  accounts.json:                  ${accounts.length} records`);
console.log(`  sites.json:                     ${sites.length} records`);
console.log(`  contacts.json:                  ${contacts.length} records`);
console.log(`  account_contact_relations.json: ${relations.length} records`);
console.log(`  contracts.json:                 ${contracts.length} records`);
console.log(`  submissions.json:               ${submissions.length} records`);
