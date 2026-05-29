import { Link } from "react-router-dom";
import { AlertTriangle, RotateCcw, ShieldAlert, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  complianceStatusVariant,
  relativeTime,
  submissionStatusVariant,
} from "@/lib/format";
import { listSubmissionsForAcco } from "@/lib/data";
import type { AccreditedCompany } from "@/types";

/**
 * The three-card "at this company" summary row on an ACCO's detail page.
 *
 * All derived from data:
 *   1. To Action scoped to this ACCO and its sites.
 *   2. Recent activity (last 3 submissions for this ACCO and its sites).
 *   3. Compliance status with a quick CTA when accreditation is not Accredited.
 */
export function AtCompanySummary({ acco }: { acco: AccreditedCompany }) {
  const subs = listSubmissionsForAcco(acco.acco_id);
  const actionRequired = subs.filter(
    (s) => s.status === "Action required",
  ).length;
  const returnedForCorrection = subs.filter(
    (s) => s.status === "Returned for correction",
  ).length;

  const recent = [...subs]
    .sort((a, b) => (a.last_updated < b.last_updated ? 1 : -1))
    .slice(0, 3);

  const needsRenewal =
    acco.accreditationStatus === "Suspended" ||
    acco.accreditationStatus === "Lapsed" ||
    acco.accreditationStatus === "Revoked";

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
              No recent submissions.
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
                {recent[0] && relativeTime(recent[0].last_updated)} ago, most recent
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
            <Badge variant={complianceStatusVariant(acco.accreditationStatus)}>
              {acco.accreditationStatus}
            </Badge>
            <span className="text-sm tabular-nums">
              Rating {acco.rating} / 5
            </span>
          </div>
          {needsRenewal && (
            <Button variant="outline" size="sm" className="mt-3">
              Start renewal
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
