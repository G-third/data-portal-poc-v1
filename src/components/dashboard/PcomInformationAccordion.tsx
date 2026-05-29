import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { EditCompanyInfoDialog } from "@/components/edit/EditCompanyInfoDialog";
import { useCurrentPcom } from "@/hooks/useCurrentPcom";

/**
 * Top-of-page accordion that exposes the current Parent Company's full
 * registration details. Collapsed by default, fixed (not draggable).
 *
 * Per the locked design, the "Edit Company Info" action lives WITH the
 * details inside the accordion (proximity = context).
 */
export function PcomInformationAccordion() {
  const { pcom } = useCurrentPcom();
  const address = pcom.address;

  const rows: Array<{ label: string; value: string | undefined }> = [
    { label: "Operational status", value: pcom.operationalStatus },
    { label: "ABN", value: pcom.abn },
    { label: "ACN", value: pcom.acn },
    { label: "Business contact", value: pcom.business_contact },
    { label: "Emergency contact", value: pcom.emergency_contact },
    { label: "Email", value: pcom.email },
    { label: "Website", value: pcom.website },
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
      <AccordionItem value="pcom-info" className="border-b-0">
        <AccordionTrigger className="px-4 hover:no-underline">
          <div className="flex flex-col items-start gap-1.5 text-left">
            <span className="text-sm font-semibold">
              Parent company information
            </span>
            <span className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{pcom.name}</span>{" "}
              <span className="tabular-nums">· {pcom.pcom_id}</span>
            </span>
          </div>
        </AccordionTrigger>
        <AccordionContent className="px-4">
          <div className="space-y-1">
            {pcom.description && (
              <p className="pb-3 text-sm text-muted-foreground">
                {pcom.description}
              </p>
            )}
            <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
              {rows.map((r) =>
                r.value ? (
                  <div
                    key={r.label}
                    className="flex flex-col gap-1.5 py-1.5 border-b border-border last:border-0"
                  >
                    <dt className="text-xs text-muted-foreground">{r.label}</dt>
                    <dd className="text-sm tabular-nums">{r.value}</dd>
                  </div>
                ) : null,
              )}
            </dl>
            <div className="pt-4">
              <EditCompanyInfoDialog account={pcom} />
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
