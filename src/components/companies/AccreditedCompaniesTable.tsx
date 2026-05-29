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
import { StarRating } from "./StarRating";
import { useCurrentPcom } from "@/hooks/useCurrentPcom";
import { listAccosForPcom, listSitesForAcco } from "@/lib/data";
import { complianceStatusVariant } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ComplianceStatus } from "@/types";

const STATUS_FILTERS: Array<"all" | ComplianceStatus> = [
  "all",
  "Accredited",
  "Suspended",
  "Lapsed",
  "Revoked",
];

export function AccreditedCompaniesTable() {
  const { pcom } = useCurrentPcom();
  const accos = listAccosForPcom(pcom.pcom_id);
  const navigate = useNavigate();

  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState<"all" | ComplianceStatus>("all");

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return accos.filter((a) => {
      if (status !== "all" && a.accreditationStatus !== status) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.acco_id.toLowerCase().includes(q)
      );
    });
  }, [accos, filter, status]);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter by name or ID..."
          className="max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-1">
          {STATUS_FILTERS.map((s) => {
            const count =
              s === "all"
                ? accos.length
                : accos.filter((a) => a.accreditationStatus === s).length;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-xs",
                  status === s
                    ? "border-foreground bg-foreground text-background"
                    : "border-input bg-background text-muted-foreground hover:bg-accent",
                )}
              >
                {s === "all" ? "All" : s} {" "}
                <span className="tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[110px]">ID</TableHead>
              <TableHead>Company name</TableHead>
              <TableHead className="w-[120px]">Rating</TableHead>
              <TableHead className="w-[140px]">Accreditation</TableHead>
              <TableHead className="w-[140px]">Operational</TableHead>
              <TableHead className="w-[80px] text-right">Sites</TableHead>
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
                  No companies match your filter.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((a) => {
                const siteCount = listSitesForAcco(a.acco_id).length;
                return (
                  <TableRow
                    key={a.acco_id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/companies/${a.acco_id}`)}
                  >
                    <TableCell className="font-mono text-xs tabular-nums">
                      {a.acco_id}
                    </TableCell>
                    <TableCell className="font-medium">{a.name}</TableCell>
                    <TableCell>
                      <StarRating rating={a.rating ?? 0} />
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={complianceStatusVariant(a.accreditationStatus)}
                      >
                        {a.accreditationStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>{a.operationalStatus}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {siteCount}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/companies/${a.acco_id}`);
                        }}
                        aria-label="Open company"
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
    </div>
  );
}
