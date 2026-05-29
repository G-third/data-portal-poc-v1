import { Link } from "react-router-dom";
import { AlertTriangle, ChevronRight, Clock, RotateCcw, ShieldAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useCurrentPcom } from "@/hooks/useCurrentPcom";
import {
  listAccosForPcom,
  listSubmissionsForPcom,
} from "@/lib/data";
import { cn } from "@/lib/utils";
import { formatDate, relativeTime } from "@/lib/format";
import type { Submission } from "@/types";

/**
 * Column 1: "To Action".
 *
 * Multi-card stack. Each card is one curated category derived from data:
 *   - Action Required: submissions in `Action Required`.
 *   - Returned for Correction: submissions in `Returned for Correction`.
 *   - Lapsed accreditations: ACCOs whose accreditationStatus is not `Accredited`.
 *   - Upcoming deadlines: submissions with next_action_due in the next 30 days.
 *
 * Each card shows count, the top 1-2 items, and a "View all" affordance.
 */
export function ToActionColumn() {
  const { pcom } = useCurrentPcom();
  const submissions = listSubmissionsForPcom(pcom.pcom_id);
  const accos = listAccosForPcom(pcom.pcom_id);

  const actionRequired = submissions.filter(
    (s) => s.status === "Action required",
  );
  const returnedForCorrection = submissions.filter(
    (s) => s.status === "Returned for correction",
  );

  const atRiskAccos = accos.filter(
    (a) =>
      a.accreditationStatus !== "Accredited" &&
      a.accreditationStatus !== "Not Accredited",
  );

  const now = new Date();
  const thirtyDaysOut = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const upcomingDeadlines = submissions.filter((s) => {
    if (!s.next_action_due) return false;
    const due = new Date(s.next_action_due);
    return due >= now && due <= thirtyDaysOut;
  });

  return (
    <>
      <CategoryCard
        title="Action required"
        count={actionRequired.length}
        icon={AlertTriangle}
        tone="warning"
      >
        {actionRequired.length === 0 ? (
          <EmptyRow label="Nothing waiting on you." />
        ) : (
          actionRequired.slice(0, 2).map((s) => (
            <SubmissionRow key={s.submission_id} submission={s} />
          ))
        )}
      </CategoryCard>

      <CategoryCard
        title="Returned for correction"
        count={returnedForCorrection.length}
        icon={RotateCcw}
        tone="destructive"
      >
        {returnedForCorrection.length === 0 ? (
          <EmptyRow label="No corrections outstanding." />
        ) : (
          returnedForCorrection.slice(0, 2).map((s) => (
            <SubmissionRow key={s.submission_id} submission={s} />
          ))
        )}
      </CategoryCard>

      <CategoryCard
        title="Lapsed accreditations"
        count={atRiskAccos.length}
        icon={ShieldAlert}
        tone="destructive"
      >
        {atRiskAccos.length === 0 ? (
          <EmptyRow label="All accreditations current." />
        ) : (
          atRiskAccos.slice(0, 2).map((a) => (
            <div
              key={a.acco_id}
              className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-accent"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{a.name}</div>
                <div className="text-xs text-muted-foreground tabular-nums">
                  {a.acco_id}
                </div>
              </div>
              <Badge variant="destructive" className="shrink-0">
                {a.accreditationStatus}
              </Badge>
            </div>
          ))
        )}
      </CategoryCard>

      <CategoryCard
        title="Upcoming deadlines"
        subtitle="Next 30 days"
        count={upcomingDeadlines.length}
        icon={Clock}
        tone="info"
      >
        {upcomingDeadlines.length === 0 ? (
          <EmptyRow label="No deadlines this month." />
        ) : (
          upcomingDeadlines.slice(0, 2).map((s) => (
            <Link
              key={s.submission_id}
              to={`/submissions/${s.submission_id}`}
              className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-accent"
            >
              <div className="min-w-0">
                <div className="truncate text-sm">{s.subject}</div>
                <div className="text-xs text-muted-foreground tabular-nums">
                  {s.submission_id}
                </div>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                {formatDate(s.next_action_due)}
              </span>
            </Link>
          ))
        )}
      </CategoryCard>
    </>
  );
}

function CategoryCard({
  title,
  subtitle,
  count,
  icon: Icon,
  tone,
  children,
}: {
  title: string;
  subtitle?: string;
  count: number;
  icon: React.ComponentType<{ className?: string }>;
  tone: "warning" | "destructive" | "info";
  children: React.ReactNode;
}) {
  const toneStyles = {
    warning: "text-warning",
    destructive: "text-destructive",
    info: "text-info",
  };

  return (
    <Card>
      <CardContent className="space-y-2 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon className={cn("size-4", toneStyles[tone])} />
            <div>
              <div className="text-sm font-medium">{title}</div>
              {subtitle && (
                <div className="text-xs text-muted-foreground">{subtitle}</div>
              )}
            </div>
          </div>
          <span className="text-lg font-semibold tabular-nums">{count}</span>
        </div>
        <div className="space-y-1">{children}</div>
        {count > 0 && (
          <button
            type="button"
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            View all <ChevronRight className="size-3" />
          </button>
        )}
      </CardContent>
    </Card>
  );
}

function SubmissionRow({ submission }: { submission: Submission }) {
  return (
    <Link
      to={`/submissions/${submission.submission_id}`}
      className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-accent"
    >
      <div className="min-w-0">
        <div className="truncate text-sm">{submission.subject}</div>
        <div className="text-xs text-muted-foreground tabular-nums">
          {submission.submission_id} · {relativeTime(submission.last_updated)}
        </div>
      </div>
    </Link>
  );
}

function EmptyRow({ label }: { label: string }) {
  return (
    <div className="px-2 py-1.5 text-xs text-muted-foreground">{label}</div>
  );
}
