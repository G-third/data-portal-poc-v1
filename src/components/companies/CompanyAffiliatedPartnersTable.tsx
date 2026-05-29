import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { findAccountById, listContractsForAcco } from "@/lib/data";
import { formatDate } from "@/lib/format";
import type { AccreditedCompany, AffiliatedPartner } from "@/types";

/**
 * Inner tab on the ACCO detail page: affiliated partners (AFCOs in active
 * contracts with this ACCO).
 */
export function CompanyAffiliatedPartnersTable({
  acco,
}: {
  acco: AccreditedCompany;
}) {
  const contracts = listContractsForAcco(acco.acco_id);

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[130px]">Contract</TableHead>
            <TableHead>Partner</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-[140px]">Start</TableHead>
            <TableHead className="w-[140px]">End</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {contracts.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={5}
                className="h-20 text-center text-muted-foreground"
              >
                No affiliated partners.
              </TableCell>
            </TableRow>
          ) : (
            contracts.map((c) => {
              const partner = findAccountById(c.afco_account_id);
              const afco = partner?.recordType === "AFCO" ? (partner as AffiliatedPartner) : null;
              return (
                <TableRow key={c.contract_id}>
                  <TableCell className="font-mono text-xs tabular-nums">
                    {c.contract_id}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{afco?.name ?? "(unknown)"}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {c.afco_account_id}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>{c.status}</TableCell>
                  <TableCell className="text-sm tabular-nums">
                    {formatDate(c.start_date)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground tabular-nums">
                    {c.end_date ? formatDate(c.end_date) : "—"}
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
