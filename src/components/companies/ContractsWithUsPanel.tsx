import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCurrentPcom } from "@/hooks/useCurrentPcom";
import {
  findAccountById,
  listContractsForAfcoUnderPcom,
} from "@/lib/data";
import { formatDate } from "@/lib/format";

/**
 * Replaces the "At-this-company summary" row on a pure Type-B AFCO detail
 * page. Lists contracts that this AFCO holds with our PCOM's ACCOs.
 */
export function ContractsWithUsPanel({ afcoId }: { afcoId: string }) {
  const { pcom } = useCurrentPcom();
  const contracts = listContractsForAfcoUnderPcom(afcoId, pcom.pcom_id);

  return (
    <Card>
      <CardContent className="space-y-1.5 p-3">
        <div className="text-xs text-muted-foreground">Contracts with us</div>
        <div className="mt-2 rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[130px]">Contract</TableHead>
                <TableHead>Our ACCO</TableHead>
                <TableHead className="w-[140px]">Start</TableHead>
                <TableHead className="w-[140px]">End</TableHead>
                <TableHead className="w-[120px]">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contracts.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-20 text-center text-muted-foreground"
                  >
                    No active contracts.
                  </TableCell>
                </TableRow>
              ) : (
                contracts.map((c) => {
                  const acco = findAccountById(c.acco_account_id);
                  return (
                    <TableRow key={c.contract_id}>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {c.contract_id}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            {acco?.name ?? "(unknown)"}
                          </span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {c.acco_account_id}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm tabular-nums">
                        {formatDate(c.start_date)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground tabular-nums">
                        {c.end_date ? formatDate(c.end_date) : "—"}
                      </TableCell>
                      <TableCell className="text-sm">{c.status}</TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
