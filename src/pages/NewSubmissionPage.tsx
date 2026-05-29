import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { FormShell } from "@/components/compliance/forms/FormShell";
import { PlaceholderForm } from "@/components/compliance/forms/PlaceholderForm";
import { QualityReportForm } from "@/components/compliance/forms/QualityReportForm";
import { Button } from "@/components/ui/button";
import { findAccountById, findSiteById } from "@/lib/data";
import { slugToSubmissionType } from "@/types";
import type { SubmissionScope } from "@/types";

/**
 * Route handler for /compliance/new/:typeSlug/:scopeId.
 *
 * Resolves the slug to a SubmissionType, infers the scope type from the
 * id prefix, validates that the entity exists, and dispatches to the
 * appropriate per-type form component (Quality report wired, others land
 * on the placeholder).
 */
export function NewSubmissionPage() {
  const { typeSlug, scopeId } = useParams<{
    typeSlug: string;
    scopeId: string;
  }>();

  const type = typeSlug ? slugToSubmissionType(typeSlug) : undefined;
  const scopeType = scopeId ? inferScopeType(scopeId) : undefined;
  const exists = scopeId
    ? scopeType === "BRCH"
      ? findSiteById(scopeId) !== undefined
      : findAccountById(scopeId) !== undefined
    : false;

  if (!type || !scopeId || !scopeType || !exists) {
    return <NotFound typeSlug={typeSlug} scopeId={scopeId} />;
  }

  return (
    <FormShell type={type} scopeType={scopeType} scopeId={scopeId}>
      {type === "Quality report" ? (
        <QualityReportForm scopeType={scopeType} scopeId={scopeId} />
      ) : (
        <PlaceholderForm type={type} />
      )}
    </FormShell>
  );
}

function inferScopeType(id: string): SubmissionScope | undefined {
  if (id.startsWith("PCOM-")) return "PCOM";
  if (id.startsWith("ACCO-")) return "ACCO";
  if (id.startsWith("BRCHO-")) return "BRCH";
  return undefined;
}

function NotFound({
  typeSlug,
  scopeId,
}: {
  typeSlug: string | undefined;
  scopeId: string | undefined;
}) {
  return (
    <div className="space-y-3">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/compliance">
          <ArrowLeft />
          Back to compliance & accreditation
        </Link>
      </Button>
      <h1 className="text-xl font-semibold tracking-tight">
        Submission form not found
      </h1>
      <p className="text-sm text-muted-foreground">
        Could not resolve form for type{" "}
        <code className="font-mono">{typeSlug ?? "?"}</code> and scope{" "}
        <code className="font-mono">{scopeId ?? "?"}</code>.
      </p>
    </div>
  );
}
