import { Link } from "react-router-dom";
import { Building2, MapPin, Network } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useCurrentPcom } from "@/hooks/useCurrentPcom";
import { listSubmissionsForPcom } from "@/lib/data";
import { relativeTime, submissionStatusVariant } from "@/lib/format";
import type { Submission, SubmissionScope } from "@/types";

/**
 * Column 2: "Recent Activity".
 *
 * Single card with a chronological feed of submission events scoped to the
 * current PCOM. Most recent first, by last_updated.
 */
export function RecentActivityColumn() {
  const { pcom } = useCurrentPcom();
  const items = [...listSubmissionsForPcom(pcom.pcom_id)]
    .sort((a, b) => (a.last_updated < b.last_updated ? 1 : -1))
    .slice(0, 10);

  return (
    <Card>
      <CardContent className="space-y-1.5 p-3">
        {items.length === 0 ? (
          <div className="px-2 py-6 text-center text-sm text-muted-foreground">
            No activity yet.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((s) => (
              <ActivityRow key={s.submission_id} submission={s} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

const SCOPE_ICONS: Record<SubmissionScope, React.ComponentType<{ className?: string }>> = {
  PCOM: Network,
  ACCO: Building2,
  BRCH: MapPin,
};

function ActivityRow({ submission }: { submission: Submission }) {
  const ScopeIcon = SCOPE_ICONS[submission.scope_type];
  return (
    <li>
      <Link
        to={`/submissions/${submission.submission_id}`}
        className="flex items-start gap-3 px-2 py-2 hover:bg-accent rounded-md"
      >
        <ScopeIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-sm">{submission.subject}</span>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {relativeTime(submission.last_updated)}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
            <span className="tabular-nums">{submission.submission_id}</span>
            <span>·</span>
            <span className="tabular-nums">{submission.scope_id}</span>
            <Badge variant={submissionStatusVariant(submission.status)} className="ml-auto">
              {submission.status}
            </Badge>
          </div>
        </div>
      </Link>
    </li>
  );
}
