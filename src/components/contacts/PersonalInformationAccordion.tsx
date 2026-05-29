import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { EditContactDialog } from "@/components/edit/EditContactDialog";
import { formatDate } from "@/lib/format";
import type { Contact } from "@/types";

/**
 * Information accordion on the Contact detail page. Collapsed by default.
 * Includes a discontinuation sub-section if the contact has been discontinued.
 */
export function PersonalInformationAccordion({
  contact,
}: {
  contact: Contact;
}) {
  const rows: Array<{ label: string; value: string | undefined }> = [
    { label: "Title", value: contact.title },
    { label: "Preferred name", value: contact.preferredName },
    {
      label: "Name effective from",
      value: contact.nameEffectiveDate
        ? formatDate(contact.nameEffectiveDate)
        : undefined,
    },
    {
      label: "Date of birth",
      value: contact.dateOfBirth ? formatDate(contact.dateOfBirth) : undefined,
    },
    { label: "Email", value: contact.email },
    { label: "Primary phone", value: contact.primary_phone },
    {
      label: "Portal notification email",
      value: contact.portalUserNotificationEmail,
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
            <span className="text-sm font-semibold">Personal information</span>
            <span className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">
                {contact.firstName} {contact.lastName}
              </span>{" "}
              <span className="tabular-nums">· {contact.contact_id}</span>
            </span>
          </div>
        </AccordionTrigger>
        <AccordionContent className="px-4">
          <div className="space-y-3">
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

            {contact.discontinued && (
              <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 space-y-1.5">
                <div className="text-xs font-medium text-destructive">
                  Discontinuation
                </div>
                <dl className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2 text-sm">
                  <DescRow
                    label="Continuing contact"
                    value={contact.discontinued.continuingContact}
                  />
                  <DescRow
                    label="Date discontinued"
                    value={formatDate(contact.discontinued.dateDiscontinued)}
                  />
                  <DescRow
                    label="Reason"
                    value={contact.discontinued.reasonForDiscontinuing}
                    span
                  />
                  {contact.discontinued.detailsOfApproval && (
                    <DescRow
                      label="Approval"
                      value={contact.discontinued.detailsOfApproval}
                      span
                    />
                  )}
                </dl>
              </div>
            )}

            <div className="pt-2">
              <EditContactDialog contact={contact} />
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

function DescRow({
  label,
  value,
  span,
}: {
  label: string;
  value: string;
  span?: boolean;
}) {
  return (
    <div className={span ? "sm:col-span-2" : ""}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm tabular-nums">{value}</dd>
    </div>
  );
}
