import { useNavigate } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listSubmissionsForBrch } from "@/lib/data";
import { formatDate, submissionStatusVariant } from "@/lib/format";

/**
 * Inner tab on the Site detail page: submissions scoped to this site.
 * Ordered by last_updated descending.
 */
export function SiteSubmissionsTable({ brchId }: { brchId: string }) {
  const navigate = useNavigate();
  const items = [...listSubmissionsForBrch(brchId)].sort((a, b) =>
    a.last_updated < b.last_updated ? 1 : -1,
  );

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[140px]">Submission</TableHead>
            <TableHead className="w-[170px]">Type</TableHead>
            <TableHead>Subject</TableHead>
            <TableHead className="w-[160px]">Status</TableHead>
            <TableHead className="w-[120px]">Submitted</TableHead>
            <TableHead className="w-[120px]">Updated</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className="h-20 text-center text-muted-foreground"
              >
                No submissions for this site.
              </TableCell>
            </TableRow>
          ) : (
            items.map((s) => (
              <TableRow
                key={s.submission_id}
                className="cursor-pointer"
                onClick={() => navigate(`/submissions/${s.submission_id}`)}
              >
                <TableCell className="font-mono text-xs tabular-nums">
                  {s.submission_id}
                </TableCell>
                <TableCell className="text-sm">{s.submission_type}</TableCell>
                <TableCell>{s.subject}</TableCell>
                <TableCell>
                  <Badge variant={submissionStatusVariant(s.status)}>
                    {s.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground tabular-nums">
                  {formatDate(s.date_submitted)}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground tabular-nums">
                  {formatDate(s.last_updated)}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
