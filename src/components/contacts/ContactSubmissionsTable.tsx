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
import { listSubmissionsByContact } from "@/lib/data";
import { formatDate, submissionStatusVariant } from "@/lib/format";

/**
 * Inner tab on the Contact detail page: submissions filed by this contact.
 * Ordered by last_updated desc.
 */
export function ContactSubmissionsTable({
  contactId,
}: {
  contactId: string;
}) {
  const navigate = useNavigate();
  const items = [...listSubmissionsByContact(contactId)].sort((a, b) =>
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
            <TableHead className="w-[120px]">Scope</TableHead>
            <TableHead className="w-[160px]">Status</TableHead>
            <TableHead className="w-[120px]">Submitted</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className="h-20 text-center text-muted-foreground"
              >
                This contact has not filed any submissions.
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
                <TableCell className="text-xs text-muted-foreground tabular-nums">
                  {s.scope_id}
                </TableCell>
                <TableCell>
                  <Badge variant={submissionStatusVariant(s.status)}>
                    {s.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground tabular-nums">
                  {formatDate(s.date_submitted)}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
