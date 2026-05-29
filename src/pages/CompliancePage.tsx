import { useState } from "react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  CascadingScopeSelector,
  type Scope,
} from "@/components/compliance/CascadingScopeSelector";
import { SubmissionTypeCards } from "@/components/compliance/SubmissionTypeCards";
import { SubmissionsDataTable } from "@/components/compliance/SubmissionsDataTable";
import { useCurrentPcom } from "@/hooks/useCurrentPcom";

/**
 * Compliance & accreditation page.
 *
 * Two zones (locked design):
 *   1. Start a new submission — collapsed-by-default accordion containing the
 *      cascading scope selector and submission cards.
 *   2. All submissions — the data table is the main focus of the page.
 */
export function CompliancePage() {
  const { pcom } = useCurrentPcom();
  const [scope, setScope] = useState<Scope>({
    scope_type: "PCOM",
    scope_id: pcom.pcom_id,
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold tracking-tight">
          Compliance & accreditation
        </h1>
        <p className="text-sm text-muted-foreground">
          Start a new submission, or browse every submission your group has on
          file with NBIR.
        </p>
      </header>

      <Accordion
        type="single"
        collapsible
        className="mb-[48px] rounded-md border border-[#4d8fb8] bg-[#e6f0f4] dark:border-[#1e3a52] dark:bg-black"
      >
        <AccordionItem value="start-submission" className="border-b-0">
          <AccordionTrigger className="px-4 hover:no-underline">
            <div className="flex flex-col items-start gap-1.5 text-left">
              <span className="text-sm font-semibold">
                Start a new submission
              </span>
              <span className="text-xs text-muted-foreground">
                Pick the scope, then choose what to submit. Card options
                change based on what you select.
              </span>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4">
            <div className="space-y-4 pt-2">
              <CascadingScopeSelector
                scope={scope}
                onScopeChange={setScope}
              />
              <SubmissionTypeCards scope={scope} />
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <section className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold">All submissions</h2>
          <p className="text-xs text-muted-foreground">
            Recent, active, and historical compliance and assessment
            activities across your group.
          </p>
        </div>
        <SubmissionsDataTable />
      </section>
    </div>
  );
}
