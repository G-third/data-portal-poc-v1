import { Link } from "react-router-dom";
import { Activity, Network, ShieldCheck, UserX } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  findAccountById,
  findSiteById,
  listRelationsForContact,
  listSubmissionsByContact,
} from "@/lib/data";
import {
  formatDate,
  relativeTime,
  submissionStatusVariant,
} from "@/lib/format";
import { isDiscontinued } from "@/types";
import type { Contact } from "@/types";

/**
 * Three-card "at this contact" summary row.
 *   - Associations count, with the primary employer highlighted.
 *   - Submissions filed count, with the most recent one shown.
 *   - Status (Active / Discontinued), with the last-updated date.
 */
export function AtContactSummary({ contact }: { contact: Contact }) {
  const relations = listRelationsForContact(contact.contact_id);
  const submissions = listSubmissionsByContact(contact.contact_id);
  const recent = [...submissions].sort((a, b) =>
    a.last_updated < b.last_updated ? 1 : -1,
  );
  const primary = relations.find((r) => r.is_primary_employer);
  const primaryEntity = primary
    ? findAccountById(primary.account_id) ?? findSiteById(primary.account_id)
    : undefined;
  const primaryEntityName = primaryEntity?.name;

  const discontinued = isDiscontinued(contact);
  const lastUpdated = contact.discontinued?.dateDiscontinued;

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <Card>
        <CardContent className="space-y-1.5 p-3">
          <div className="text-xs text-muted-foreground">Associations</div>
          <div className="flex items-center gap-2">
            <Network className="size-4 text-muted-foreground" />
            <span className="text-2xl font-semibold tabular-nums">
              {relations.length}
            </span>
          </div>
          {primaryEntityName && (
            <div className="text-xs text-muted-foreground">
              Primary:{" "}
              <span className="text-foreground">{primaryEntityName}</span>
              {primary?.operational_role && (
                <> — {primary.operational_role}</>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-1.5 p-3">
          <div className="text-xs text-muted-foreground">Submissions filed</div>
          <div className="flex items-center gap-2">
            <Activity className="size-4 text-muted-foreground" />
            <span className="text-2xl font-semibold tabular-nums">
              {submissions.length}
            </span>
          </div>
          {recent.length > 0 ? (
            <Link
              to={`/submissions/${recent[0].submission_id}`}
              className="block text-xs rounded-md hover:underline"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-muted-foreground">
                  {recent[0].subject}
                </span>
                <Badge variant={submissionStatusVariant(recent[0].status)}>
                  {recent[0].status}
                </Badge>
              </div>
              <div className="text-muted-foreground tabular-nums">
                {recent[0].submission_id} · {relativeTime(recent[0].last_updated)}
              </div>
            </Link>
          ) : (
            <div className="text-xs text-muted-foreground">
              Has not filed any submissions.
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-1.5 p-3">
          <div className="text-xs text-muted-foreground">Status</div>
          <div className="flex items-center gap-2">
            {discontinued ? (
              <>
                <UserX className="size-4 text-destructive" />
                <Badge variant="destructive">Discontinued</Badge>
              </>
            ) : (
              <>
                <ShieldCheck className="size-4 text-success" />
                <Badge variant="success">Active</Badge>
              </>
            )}
          </div>
          {discontinued && lastUpdated && (
            <div className="text-xs text-muted-foreground tabular-nums">
              Discontinued {formatDate(lastUpdated)}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
