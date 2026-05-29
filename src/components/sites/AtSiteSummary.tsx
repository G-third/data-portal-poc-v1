import { Link } from "react-router-dom";
import {
  AlertTriangle,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { findAccountById, listSubmissionsForBrch } from "@/lib/data";
import {
  complianceStatusVariant,
  relativeTime,
  submissionStatusVariant,
} from "@/lib/format";
import type { AccreditedCompany, Site } from "@/types";

/**
 * Three-card "at this site" summary row. All derived from data:
 *   - To Action scoped to this site.
 *   - Recent activity (last 3 site-scoped submissions).
 *   - Compliance status inherited from the parent ACCO, with a CTA if the
 *     parent is not currently Accredited.
 */
export function AtSiteSummary({ site }: { site: Site }) {
  const parent = findAccountById(site.parent_acco_id);
  const parentAcco =
    parent?.recordType === "ACCO" ? (parent as AccreditedCompany) : null;
  const inheritedCompliance =
    parentAcco?.accreditationStatus ?? "Not Accredited";
  const needsRenewal =
    inheritedCompliance === "Suspended" ||
    inheritedCompliance === "Lapsed" ||
    inheritedCompliance === "Revoked";

  const subs = listSubmissionsForBrch(site.brch_id);
  const actionRequired = subs.filter(
    (s) => s.status === "Action required",
  ).length;
  const returnedForCorrection = subs.filter(
    (s) => s.status === "Returned for correction",
  ).length;

  const recent = [...subs]
    .sort((a, b) => (a.last_updated < b.last_updated ? 1 : -1))
    .slice(0, 3);

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <Card>
        <CardContent className="space-y-1.5 p-3">
          <div className="text-xs text-muted-foreground">To action</div>
          <div className="space-y-1.5">
            <Row
              icon={AlertTriangle}
              tone="warning"
              label="Action required"
              count={actionRequired}
            />
            <Row
              icon={RotateCcw}
              tone="destructive"
              label="Returned for correction"
              count={returnedForCorrection}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-1.5 p-3">
          <div className="text-xs text-muted-foreground">Recent activity</div>
          {recent.length === 0 ? (
            <div className="text-sm text-muted-foreground">
              No site-scoped submissions yet.
            </div>
          ) : (
            <ul className="space-y-1">
              {recent.map((s) => (
                <li key={s.submission_id}>
                  <Link
                    to={`/submissions/${s.submission_id}`}
                    className="flex items-baseline justify-between gap-2 rounded-md py-0.5 hover:underline"
                  >
                    <span className="truncate text-sm">{s.subject}</span>
                    <Badge
                      variant={submissionStatusVariant(s.status)}
                      className="shrink-0"
                    >
                      {s.status}
                    </Badge>
                  </Link>
                </li>
              ))}
              <li className="text-xs text-muted-foreground">
                {recent[0] && relativeTime(recent[0].last_updated)} ago, most
                recent
              </li>
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-1.5 p-3">
          <div className="text-xs text-muted-foreground">Compliance status</div>
          <div className="flex items-center gap-2">
            {needsRenewal ? (
              <ShieldAlert className="size-4 text-destructive" />
            ) : (
              <ShieldCheck className="size-4 text-success" />
            )}
            <Badge variant={complianceStatusVariant(inheritedCompliance)}>
              {inheritedCompliance}
            </Badge>
            <span className="text-xs text-muted-foreground">
              inherited from parent
            </span>
          </div>
          {needsRenewal && parentAcco && (
            <Button variant="outline" size="sm" className="mt-3" asChild>
              <Link to={`/companies/${parentAcco.acco_id}`}>
                Open parent to renew
              </Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Row({
  icon: Icon,
  tone,
  label,
  count,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone: "warning" | "destructive";
  label: string;
  count: number;
}) {
  const colorClass =
    tone === "warning" ? "text-warning" : "text-destructive";
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="inline-flex items-center gap-2">
        <Icon className={`size-4 ${colorClass}`} />
        <span className="text-muted-foreground">{label}</span>
      </span>
      <span className="tabular-nums font-medium">{count}</span>
    </div>
  );
}
