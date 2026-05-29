import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { EditCompanyInfoDialog } from "@/components/edit/EditCompanyInfoDialog";
import { complianceStatusVariant } from "@/lib/format";
import type {
  AccreditedCompany,
  AffiliatedPartner,
  ParentCompany,
} from "@/types";

/**
 * Reusable information accordion for any non-PCOM Account.
 *
 * Renders the full registration block. Includes an Accreditation sub-block
 * only when the record carries Type A (an `accreditationStatus` is present).
 *
 * Collapsed by default to match the dashboard pattern.
 */
export function AccountInformationAccordion({
  account,
}: {
  account: AccreditedCompany | AffiliatedPartner | ParentCompany;
}) {
  const isACCO = account.recordType === "ACCO";

  const address = account.address;
  const fieldRows: Array<{ label: string; value: string | undefined }> = [
    { label: "Operational status", value: account.operationalStatus },
    { label: "ABN", value: account.abn },
    { label: "ACN", value: account.acn },
    { label: "Business contact", value: account.business_contact },
    { label: "Emergency contact", value: account.emergency_contact },
    { label: "Email", value: account.email },
    { label: "Website", value: account.website },
    {
      label: "Registered address",
      value: address
        ? `${address.street}, ${address.suburb} ${address.state} ${address.postcode}, ${address.country}`
        : undefined,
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
            <span className="text-sm font-semibold">Company information</span>
            <span className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{account.name}</span>{" "}
              <span className="tabular-nums">· {accountId(account)}</span>
            </span>
          </div>
        </AccordionTrigger>
        <AccordionContent className="px-4">
          <div className="space-y-3">
            {account.description && (
              <p className="text-sm text-muted-foreground">
                {account.description}
              </p>
            )}

            {isACCO && (
              <div className="rounded-md border bg-muted/30 p-3">
                <div className="text-xs text-muted-foreground">
                  Accreditation
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <Badge
                    variant={complianceStatusVariant(
                      account.accreditationStatus,
                    )}
                  >
                    {account.accreditationStatus}
                  </Badge>
                  <span className="text-sm tabular-nums">
                    Rating {account.rating} / 5
                  </span>
                </div>
              </div>
            )}

            <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
              {fieldRows.map((r) =>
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
              <EditCompanyInfoDialog account={account} />
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

function accountId(
  a: AccreditedCompany | AffiliatedPartner | ParentCompany,
): string {
  if (a.recordType === "ACCO") return a.acco_id;
  if (a.recordType === "AFCO") return a.afco_id;
  return a.pcom_id;
}
