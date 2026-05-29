import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CornerDownRight,
  ExternalLink,
  MapPin,
  Network,
  UserRound,
} from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  findAccountById,
  findContactById,
  findSiteById,
  findSubmissionById,
} from "@/lib/data";
import {
  formatDate,
  relativeTime,
  submissionStatusVariant,
} from "@/lib/format";
import type { Submission, SubmissionScope } from "@/types";

const SCOPE_ICONS: Record<
  SubmissionScope,
  React.ComponentType<{ className?: string }>
> = {
  PCOM: Network,
  ACCO: Building2,
  BRCH: MapPin,
};

/**
 * Submission detail page.
 *
 *   - Back link to /compliance.
 *   - Header with type + status badges and the submission's subject.
 *   - Submission information accordion (collapsed): full metadata, scope link,
 *     submitter link, related submission link if it's a Ratings challenge.
 *   - Activity timeline: a minimal placeholder showing submitted -> last
 *     updated -> next action due, until the real lifecycle history is modelled.
 *   - Form data: placeholder block. The actual per-type form bodies are
 *     deferred and will land when each compliance form is built.
 */
export function SubmissionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const submission = id ? findSubmissionById(id) : undefined;

  if (!submission) return <NotFound id={id} />;

  const ScopeIcon = SCOPE_ICONS[submission.scope_type];
  const scopeRef = resolveScopeRef(submission);
  const submitter = findContactById(submission.submitted_by_contact_id);
  const related = submission.related_submission_id
    ? findSubmissionById(submission.related_submission_id)
    : null;

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" asChild className="-ml-2">
        <Link to="/compliance">
          <ArrowLeft />
          Back to compliance & accreditation
        </Link>
      </Button>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{submission.submission_type}</Badge>
          <Badge variant={submissionStatusVariant(submission.status)}>
            {submission.status}
          </Badge>
          <span className="text-xs text-muted-foreground tabular-nums">
            {submission.submission_id}
          </span>
        </div>
        <h1 className="text-xl font-semibold tracking-tight">
          {submission.subject}
        </h1>
        {scopeRef && (
          <div className="inline-flex items-center gap-1 rounded-md border bg-muted/30 px-2.5 py-1 text-xs">
            <ScopeIcon className="size-3.5 text-muted-foreground" />
            {scopeRef.href ? (
              <Link
                to={scopeRef.href}
                className="font-medium hover:underline"
              >
                {scopeRef.name}
              </Link>
            ) : (
              <span className="font-medium">{scopeRef.name}</span>
            )}
            <span className="tabular-nums text-muted-foreground">
              · {submission.scope_id}
            </span>
          </div>
        )}
      </header>

      <Accordion
        type="single"
        collapsible
        className="rounded-md border bg-card text-card-foreground"
      >
        <AccordionItem value="info" className="border-b-0">
          <AccordionTrigger className="px-4 hover:no-underline">
            <div className="flex flex-col items-start gap-1.5 text-left">
              <span className="text-sm font-semibold">Submission information</span>
              <span className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">
                  {submission.submission_type}
                </span>{" "}
                <span className="tabular-nums">· {submission.submission_id}</span>
              </span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
              <Field label="Type" value={submission.submission_type} />
              <Field label="Status" value={submission.status} />
              <Field
                label="Scope"
                value={
                  scopeRef
                    ? `${scopeRef.name} · ${submission.scope_id}`
                    : submission.scope_id
                }
              />
              <Field
                label="Submitted by"
                value={
                  submitter
                    ? `${submitter.firstName} ${submitter.lastName} · ${submitter.contact_id}`
                    : submission.submitted_by_contact_id
                }
              />
              <Field
                label="Date submitted"
                value={formatDate(submission.date_submitted)}
              />
              <Field
                label="Last updated"
                value={`${formatDate(submission.last_updated)} · ${relativeTime(submission.last_updated)}`}
              />
              {submission.next_action_due && (
                <Field
                  label="Next action due"
                  value={formatDate(submission.next_action_due)}
                />
              )}
              {related && (
                <Field
                  label="Related submission"
                  value={
                    <Link
                      to={`/submissions/${related.submission_id}`}
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      <span className="tabular-nums">{related.submission_id}</span>
                      <ExternalLink className="size-3" />
                    </Link>
                  }
                />
              )}
            </dl>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {submitter && (
                <Button variant="outline" size="sm" asChild>
                  <Link to={`/contacts/${submitter.contact_id}`}>
                    <UserRound />
                    Open submitter
                  </Link>
                </Button>
              )}
              {scopeRef?.href && (
                <Button variant="outline" size="sm" asChild>
                  <Link to={scopeRef.href}>
                    <ScopeIcon />
                    Open {submission.scope_type.toLowerCase()}
                  </Link>
                </Button>
              )}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <Card>
        <CardContent className="space-y-1.5 p-4">
          <div className="text-xs text-muted-foreground">Activity</div>
          <ul className="space-y-2 text-sm">
            <ActivityItem
              date={submission.date_submitted}
              label="Submitted"
              detail={
                submitter ? `by ${submitter.firstName} ${submitter.lastName}` : ""
              }
            />
            {submission.last_updated !== submission.date_submitted && (
              <ActivityItem
                date={submission.last_updated}
                label={`Status: ${submission.status}`}
                detail={`Last updated ${relativeTime(submission.last_updated)}`}
              />
            )}
            {submission.next_action_due && (
              <ActivityItem
                date={submission.next_action_due}
                label="Next action due"
                detail="Awaiting your response"
                pending
              />
            )}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-1.5 p-4">
          <div className="text-xs text-muted-foreground">Form data</div>
          <p className="text-sm text-muted-foreground">
            The full form body for {submission.submission_type.toLowerCase()}{" "}
            submissions is not yet built. Once the form for this type is
            implemented, the submitted data, attached documents, and NBIR
            feedback will render here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5 border-b border-border py-1.5 last:border-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm tabular-nums">{value}</dd>
    </div>
  );
}

function ActivityItem({
  date,
  label,
  detail,
  pending,
}: {
  date: string;
  label: string;
  detail: string;
  pending?: boolean;
}) {
  return (
    <li className="flex items-start gap-2">
      <Calendar
        className={`mt-0.5 size-3.5 shrink-0 ${pending ? "text-warning" : "text-muted-foreground"}`}
      />
      <div className="flex flex-1 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span className="flex items-baseline gap-2">
          <span className="tabular-nums">{formatDate(date)}</span>
          <CornerDownRight className="size-3 text-muted-foreground" />
          <span>{label}</span>
        </span>
        {detail && (
          <span className="text-xs text-muted-foreground">{detail}</span>
        )}
      </div>
    </li>
  );
}

function resolveScopeRef(submission: Submission): {
  name: string;
  href?: string;
} | null {
  if (submission.scope_type === "PCOM") {
    const acc = findAccountById(submission.scope_id);
    return acc ? { name: acc.name } : null;
  }
  if (submission.scope_type === "ACCO") {
    const acc = findAccountById(submission.scope_id);
    return acc?.recordType === "ACCO"
      ? { name: acc.name, href: `/companies/${acc.acco_id}` }
      : null;
  }
  // BRCH
  const site = findSiteById(submission.scope_id);
  return site
    ? { name: site.name, href: `/sites/${site.brch_id}` }
    : null;
}

function NotFound({ id }: { id: string | undefined }) {
  return (
    <div className="space-y-3">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/compliance">
          <ArrowLeft />
          Back to compliance & accreditation
        </Link>
      </Button>
      <h1 className="text-xl font-semibold tracking-tight">
        Submission not found
      </h1>
      <p className="text-sm text-muted-foreground">
        No submission matches the id <code className="font-mono">{id}</code>.
      </p>
    </div>
  );
}
