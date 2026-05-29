import { Star } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { findContactById, listRelationsForAccount } from "@/lib/data";

/**
 * Inner tab on a Company detail page: contacts associated with this account.
 * One row per (contact, account) relation, scoped to this account.
 *
 * Per the entity-detail-page row semantics from the locked design:
 * a contact appears once per entity. operational_role and
 * compliance_designations are the values from THIS relation only.
 */
export function CompanyContactsTable({
  accountId,
}: {
  accountId: string;
}) {
  const relations = listRelationsForAccount(accountId);

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[130px]">ID</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Operational role</TableHead>
            <TableHead>Compliance designations</TableHead>
            <TableHead className="w-[160px]">Email</TableHead>
            <TableHead className="w-[40px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {relations.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className="h-20 text-center text-muted-foreground"
              >
                No contacts associated with this account.
              </TableCell>
            </TableRow>
          ) : (
            relations.map((r) => {
              const contact = findContactById(r.contact_id);
              const fullName = contact
                ? `${contact.firstName} ${contact.lastName}`
                : "(unknown)";
              return (
                <TableRow key={r.contact_id}>
                  <TableCell className="font-mono text-xs tabular-nums">
                    {r.contact_id}
                  </TableCell>
                  <TableCell className="font-medium">{fullName}</TableCell>
                  <TableCell className="text-sm">
                    {r.operational_role}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {r.compliance_designations.length === 0 ? (
                        <span className="text-xs text-muted-foreground">
                          —
                        </span>
                      ) : (
                        r.compliance_designations.map((d) => (
                          <Badge
                            key={d}
                            variant={
                              d === "Primary contact" ? "info" : "secondary"
                            }
                            className="text-xs"
                          >
                            {d}
                          </Badge>
                        ))
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground tabular-nums">
                    {contact?.email ?? "—"}
                  </TableCell>
                  <TableCell>
                    {r.is_primary_employer && (
                      <Star
                        className="size-3.5 fill-current text-muted-foreground"
                        aria-label="Primary employer"
                      />
                    )}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
