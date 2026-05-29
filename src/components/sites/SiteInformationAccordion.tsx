import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { EditSiteInfoDialog } from "@/components/edit/EditSiteInfoDialog";
import { findAccountById } from "@/lib/data";
import { complianceStatusVariant } from "@/lib/format";
import type { AccreditedCompany, Site } from "@/types";

/**
 * Information accordion on the Site detail page. Collapsed by default.
 *
 * Includes a read-only inherited compliance block that links back to the
 * parent ACCO, so the user can drill up.
 */
export function SiteInformationAccordion({ site }: { site: Site }) {
  const parent = findAccountById(site.parent_acco_id);
  const parentAcco =
    parent?.recordType === "ACCO" ? (parent as AccreditedCompany) : null;
  const inheritedCompliance = parentAcco?.accreditationStatus ?? "Not Accredited";
  const address = site.address;

  const rows: Array<{ label: string; value: string | undefined }> = [
    { label: "Operational status", value: site.operationalStatus },
    { label: "Account type", value: site.account_type },
    { label: "Asset transfer status", value: site.asset_transfer_status },
    { label: "Business contact", value: site.business_contact },
    { label: "Alternate phone", value: site.alternate_phone },
    { label: "Emergency contact", value: site.emergency_contact },
    { label: "Email", value: site.email },
    { label: "Website", value: site.website },
    {
      label: "Address",
      value: `${address.street}, ${address.suburb} ${address.state} ${address.postcode}, ${address.country}`,
    },
  ];

  return (
    <Accordion
      type="single"
      collapsible
      className="rounded-md border bg-card text-card-foreground"
    >
      <AccordionItem value="info" className="border-b-0">
        <AccordionTrigger className="px-4 hover:no-underline">
          <div className="flex flex-col items-start gap-1.5 text-left">
            <span className="text-sm font-semibold">Site information</span>
            <span className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{site.name}</span>{" "}
              <span className="tabular-nums">· {site.brch_id}</span>
            </span>
          </div>
        </AccordionTrigger>
        <AccordionContent className="px-4">
          <div className="space-y-3">
            {site.description && (
              <p className="text-sm text-muted-foreground">
                {site.description}
              </p>
            )}

            <div className="rounded-md border bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">
                Inherited compliance (from parent)
              </div>
              <div className="mt-1 flex items-center gap-2">
                <Badge variant={complianceStatusVariant(inheritedCompliance)}>
                  {inheritedCompliance}
                </Badge>
                {parentAcco && (
                  <Link
                    to={`/companies/${parentAcco.acco_id}`}
                    className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                  >
                    {parentAcco.name}
                    <ExternalLink className="size-3" />
                  </Link>
                )}
              </div>
            </div>

            <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
              {rows.map((r) =>
                r.value ? (
                  <div
                    key={r.label}
                    className="flex flex-col gap-1.5 border-b border-border py-1.5 last:border-0"
                  >
                    <dt className="text-xs text-muted-foreground">{r.label}</dt>
                    <dd className="text-sm tabular-nums">{r.value}</dd>
                  </div>
                ) : null,
              )}
            </dl>

            <div className="pt-2">
              <EditSiteInfoDialog site={site} />
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
