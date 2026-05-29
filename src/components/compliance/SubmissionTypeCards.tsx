import { Link } from "react-router-dom";
import {
  BadgePlus,
  ClipboardCheck,
  FileText,
  HandCoins,
  RotateCcw,
  Scale,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { findAccountById, findSiteById } from "@/lib/data";
import { cn } from "@/lib/utils";
import {
  isAccreditationRenewalCardEnabled,
  submissionTypeToSlug,
  visibleSubmissionTypesForScope,
} from "@/types";
import type { SubmissionType } from "@/types";
import type { Scope } from "./CascadingScopeSelector";

interface CardSpec {
  type: SubmissionType;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CARD_SPECS: Record<SubmissionType, CardSpec> = {
  "New company accreditation": {
    type: "New company accreditation",
    title: "Apply for new company accreditation",
    description:
      "Submit an accreditation application for a new subsidiary under your parent company.",
    icon: BadgePlus,
  },
  "Accreditation renewal": {
    type: "Accreditation renewal",
    title: "Accreditation renewal",
    description:
      "Restore an accredited company's Type A status after lapse, suspension, or revocation.",
    icon: RotateCcw,
  },
  Determination: {
    type: "Determination",
    title: "Request a determination",
    description: "Seek an official ruling or change in circumstance.",
    icon: Scale,
  },
  "Financial report": {
    type: "Financial report",
    title: "Lodge financial report",
    description: "Submit quarterly or annual financial disclosures.",
    icon: FileText,
  },
  "Quality report": {
    type: "Quality report",
    title: "Submit quality report",
    description:
      "Lodge formal quality indicator reports. The outcome drives the company's rating.",
    icon: ClipboardCheck,
  },
  "Funding request": {
    type: "Funding request",
    title: "Funding request",
    description: "Request funding or special operational allowances for a site.",
    icon: HandCoins,
  },
  "Ratings challenge": {
    type: "Ratings challenge",
    title: "Ratings challenge",
    description:
      "Challenge a quality report rating outcome. Filed from the company detail page.",
    icon: ClipboardCheck,
  },
  "Compliance action response": {
    type: "Compliance action response",
    title: "Compliance action response",
    description: "Respond to an NBIR-initiated compliance action.",
    icon: ClipboardCheck,
  },
};

/**
 * The submission card stack on the Compliance & accreditation page.
 *
 * Visible types come from the locked scope-driven rules. The AR card is
 * always rendered at ACCO scope but disabled (dimmed + tooltip explaining
 * why) when the selected ACCO's accreditation does not need renewal.
 */
export function SubmissionTypeCards({ scope }: { scope: Scope }) {
  const types = visibleSubmissionTypesForScope(
    scope.scope_type,
    scope.scope_type === "BRCH",
  );

  // Determine AR enablement when an ACCO is selected.
  let arDisabledReason: string | null = null;
  if (scope.scope_type === "ACCO" || scope.scope_type === "BRCH") {
    const acco = findAccountById(
      scope.scope_type === "ACCO"
        ? scope.scope_id
        : findParentAccoId(scope.scope_id),
    );
    if (acco && acco.recordType === "ACCO") {
      const enabled = isAccreditationRenewalCardEnabled(acco.accreditationStatus);
      if (!enabled) {
        arDisabledReason =
          acco.accreditationStatus === "Accredited"
            ? "Accreditation is active. Renewal is not yet required."
            : acco.accreditationStatus === "Not Accredited"
              ? "This company has never been accredited. Use \"New company accreditation\" instead."
              : "Renewal is not applicable in the current state.";
      }
    }
  }

  return (
    <TooltipProvider delayDuration={150}>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {types.map((type) => {
          const spec = CARD_SPECS[type];
          const disabled =
            type === "Accreditation renewal" && arDisabledReason !== null;
          const href = `/compliance/new/${submissionTypeToSlug(type)}/${scope.scope_id}`;
          const card = (
            <SubmissionCard
              key={type}
              spec={spec}
              disabled={disabled}
              href={href}
            />
          );
          if (disabled && arDisabledReason) {
            return (
              <Tooltip key={type}>
                <TooltipTrigger asChild>{card}</TooltipTrigger>
                <TooltipContent>{arDisabledReason}</TooltipContent>
              </Tooltip>
            );
          }
          return card;
        })}
      </div>
    </TooltipProvider>
  );
}

function SubmissionCard({
  spec,
  disabled,
  href,
}: {
  spec: CardSpec;
  disabled: boolean;
  href: string;
}) {
  const className = cn(
    "group block h-full transition-colors",
    disabled
      ? "opacity-50 cursor-not-allowed"
      : "hover:ring-2 hover:ring-ring cursor-pointer",
  );

  const inner = (
    <Card className="flex h-full flex-col border">
      <CardContent className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-8 items-center justify-center rounded-md border bg-muted">
            <spec.icon className="size-4 text-foreground" />
          </span>
          <div className="text-sm font-medium leading-tight">{spec.title}</div>
        </div>
        <p className="text-xs text-muted-foreground">{spec.description}</p>
      </CardContent>
    </Card>
  );

  if (disabled) {
    return (
      <div
        role="button"
        aria-disabled
        tabIndex={-1}
        className={className}
      >
        {inner}
      </div>
    );
  }

  return (
    <Link to={href} className={className}>
      {inner}
    </Link>
  );
}

function findParentAccoId(brchId: string): string {
  return findSiteById(brchId)?.parent_acco_id ?? "";
}
