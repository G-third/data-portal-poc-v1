import { Card, CardContent } from "@/components/ui/card";
import { useCurrentPcom } from "@/hooks/useCurrentPcom";
import {
  listAccosForPcom,
  listAffiliatedPartnersForPcom,
  listContractsForPcom,
  listRelationsForAccount,
  listSitesForAcco,
  listSubmissionsForPcom,
} from "@/lib/data";

/**
 * Column 4: "Stats".
 *
 * Multi-card stack of FYI entity counters with optional small breakdowns.
 * The dashboard's lowest-altitude column.
 */
export function StatsColumn() {
  const { pcom } = useCurrentPcom();
  const accos = listAccosForPcom(pcom.pcom_id);
  const partners = listAffiliatedPartnersForPcom(pcom.pcom_id);
  const sites = accos.flatMap((a) => listSitesForAcco(a.acco_id));
  const contracts = listContractsForPcom(pcom.pcom_id).filter(
    (c) => c.status === "Active",
  );

  const operationalSites = sites.filter(
    (s) => s.operationalStatus === "Operational",
  ).length;
  const inactiveSites = sites.filter(
    (s) => s.operationalStatus === "Inactive",
  ).length;
  const decommissionedSites = sites.filter(
    (s) => s.operationalStatus === "Decommissioned",
  ).length;

  const ownedAccountIds = new Set<string>([
    pcom.pcom_id,
    ...accos.map((a) => a.acco_id),
    ...sites.map((s) => s.brch_id),
  ]);
  const contactRelations = [...ownedAccountIds].flatMap((id) =>
    listRelationsForAccount(id),
  );
  const distinctContactIds = new Set(contactRelations.map((r) => r.contact_id));

  const avgRating =
    accos.length === 0
      ? 0
      : accos.reduce((sum, a) => sum + (a.rating ?? 0), 0) / accos.length;

  const submissions = listSubmissionsForPcom(pcom.pcom_id);
  const openSubmissions = submissions.filter(
    (s) =>
      s.status === "Submitted" ||
      s.status === "Under review" ||
      s.status === "Action required" ||
      s.status === "Returned for correction",
  ).length;

  return (
    <>
      <StatCard
        label="Accredited Companies"
        value={accos.length}
        sub={`Avg rating ${avgRating.toFixed(1)} / 5`}
      />
      <StatCard
        label="Affiliated partners"
        value={partners.length}
        sub={`${contracts.length} active contracts`}
      />
      <StatCard
        label="Sites"
        value={sites.length}
        sub={`${operationalSites} operational · ${inactiveSites} inactive · ${decommissionedSites} decommissioned`}
      />
      <StatCard
        label="Contacts"
        value={distinctContactIds.size}
        sub={`${contactRelations.length} relations`}
      />
      <StatCard label="Open submissions" value={openSubmissions} />
    </>
  );
}

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: number;
  sub?: string;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-1.5 p-3">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-2xl font-semibold tabular-nums">{value}</div>
        {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
      </CardContent>
    </Card>
  );
}
