import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  accounts,
  findAccountById,
  listAccosForPcom,
  listAffiliatedPartnersForPcom,
  listContractsForAfcoUnderPcom,
} from "@/lib/data";

export function AffiliatedPartnersTable() {
  const { pcom } = useCurrentPcom();
  const partners = listAffiliatedPartnersForPcom(pcom.pcom_id);
  const navigate = useNavigate();

  const [filter, setFilter] = useState("");

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return partners;
    return partners.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.afco_id.toLowerCase().includes(q),
    );
  }, [partners, filter]);

  // Pre-compute the "Works With" set and contract count per partner.
  const ourAccos = useMemo(
    () => new Map(listAccosForPcom(pcom.pcom_id).map((a) => [a.acco_id, a])),
    [pcom.pcom_id],
  );

  return (
    <div className="space-y-3">
      <Input
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filter by name or ID..."
        className="max-w-sm"
      />
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[110px]">ID</TableHead>
              <TableHead>Company name</TableHead>
              <TableHead>Parent company</TableHead>
              <TableHead>Works with</TableHead>
              <TableHead className="w-[120px] text-right">
                Active Contracts
              </TableHead>
              <TableHead className="w-[140px]">Operational</TableHead>
              <TableHead className="w-[100px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-24 text-center text-muted-foreground"
                >
                  No affiliated partners match your filter.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((a) => {
                const contracts = listContractsForAfcoUnderPcom(
                  a.afco_id,
                  pcom.pcom_id,
                );
                const parent = findAccountById(a.parent_pcom_id);
                const worksWith = contracts
                  .map((c) => ourAccos.get(c.acco_account_id))
                  .filter((x) => x !== undefined);
                return (
                  <TableRow
                    key={a.afco_id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/companies/${a.afco_id}`)}
                  >
                    <TableCell className="font-mono text-xs tabular-nums">
                      {a.afco_id}
                    </TableCell>
                    <TableCell className="font-medium">{a.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {parent?.name ?? "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {worksWith.slice(0, 2).map((acco) => (
                          <Badge
                            key={acco.acco_id}
                            variant="secondary"
                            className="text-xs"
                          >
                            {acco.name}
                          </Badge>
                        ))}
                        {worksWith.length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{worksWith.length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {contracts.length}
                    </TableCell>
                    <TableCell>{a.operationalStatus}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/companies/${a.afco_id}`);
                        }}
                        aria-label="Open partner"
                      >
                        <ChevronRight />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">
        {filtered.length} partner{filtered.length === 1 ? "" : "s"}, drawn
        from {accounts.filter((a) => a.recordType === "AFCO").length} unique
        affiliated companies across all parent groups.
      </p>
    </div>
  );
}
