import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Building2, MapPin, Network } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  findAccountById,
  findSiteById,
} from "@/lib/data";
import type { SubmissionScope, SubmissionType } from "@/types";

const SCOPE_ICONS: Record<
  SubmissionScope,
  React.ComponentType<{ className?: string }>
> = {
  PCOM: Network,
  ACCO: Building2,
  BRCH: MapPin,
};

/**
 * Reusable shell for any "new submission" form page.
 *
 *   - Back link.
 *   - Header: [Type] badge + page title + scope breadcrumb pill.
 *   - Scope context card showing the entity the submission will be filed for.
 *   - Children: the per-type form sections.
 *   - Sticky footer with Cancel + Save draft + Submit buttons (rendered by
 *     each form so the labels/handlers can vary).
 */
export function FormShell({
  type,
  scopeType,
  scopeId,
  children,
}: {
  type: SubmissionType;
  scopeType: SubmissionScope;
  scopeId: string;
  children: React.ReactNode;
}) {
  const scopeRef = resolveScope(scopeType, scopeId);
  const ScopeIcon = SCOPE_ICONS[scopeType];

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
          <Badge variant="secondary">{type}</Badge>
          <Badge variant="info">New submission</Badge>
        </div>
        <h1 className="text-xl font-semibold tracking-tight">
          File a {type.toLowerCase()}
        </h1>
        {scopeRef && (
          <div className="inline-flex items-center gap-1 rounded-md border bg-muted/30 px-2.5 py-1 text-xs">
            <ScopeIcon className="size-3.5 text-muted-foreground" />
            {scopeRef.href ? (
              <Link to={scopeRef.href} className="font-medium hover:underline">
                {scopeRef.name}
              </Link>
            ) : (
              <span className="font-medium">{scopeRef.name}</span>
            )}
            <span className="tabular-nums text-muted-foreground">· {scopeId}</span>
          </div>
        )}
      </header>

      <Card>
        <CardContent className="space-y-1.5 p-4">
          <div className="text-xs text-muted-foreground">Filing for</div>
          {scopeRef ? (
            <div className="flex items-start gap-3">
              <ScopeIcon className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              <div>
                <div className="text-sm font-medium">{scopeRef.name}</div>
                <div className="text-xs text-muted-foreground tabular-nums">
                  {scopeType} · {scopeId}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">
              Unknown scope: {scopeId}
            </div>
          )}
        </CardContent>
      </Card>

      {children}
    </div>
  );
}

function resolveScope(
  scopeType: SubmissionScope,
  scopeId: string,
): { name: string; href?: string } | null {
  if (scopeType === "PCOM") {
    const acc = findAccountById(scopeId);
    return acc ? { name: acc.name } : null;
  }
  if (scopeType === "ACCO") {
    const acc = findAccountById(scopeId);
    return acc?.recordType === "ACCO"
      ? { name: acc.name, href: `/companies/${acc.acco_id}` }
      : null;
  }
  const site = findSiteById(scopeId);
  return site ? { name: site.name, href: `/sites/${site.brch_id}` } : null;
}
