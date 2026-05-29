import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listSitesForAcco } from "@/lib/data";
import { complianceStatusVariant } from "@/lib/format";
import type { AccreditedCompany } from "@/types";

/**
 * Inner tab on the ACCO detail page: sites belonging to this ACCO.
 * Compliance status is derived from the parent ACCO's accreditationStatus.
 */
export function CompanySitesTable({ acco }: { acco: AccreditedCompany }) {
  const sites = listSitesForAcco(acco.acco_id);
  const inheritedCompliance = acco.accreditationStatus;

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[130px]">ID</TableHead>
            <TableHead>Site name</TableHead>
            <TableHead>Location</TableHead>
            <TableHead className="w-[140px]">Operational</TableHead>
            <TableHead className="w-[140px]">Compliance</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sites.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="h-20 text-center text-muted-foreground">
                No sites for this company.
              </TableCell>
            </TableRow>
          ) : (
            sites.map((s) => (
              <TableRow key={s.brch_id}>
                <TableCell className="font-mono text-xs tabular-nums">
                  {s.brch_id}
                </TableCell>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell className="text-sm text-muted-foreground tabular-nums">
                  {s.address.suburb}, {s.address.state}
                </TableCell>
                <TableCell>{s.operationalStatus}</TableCell>
                <TableCell>
                  <Badge variant={complianceStatusVariant(inheritedCompliance)}>
                    {inheritedCompliance}
                  </Badge>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
