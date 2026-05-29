import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { SubmissionType } from "@/types";

/**
 * Stub form rendered for submission types whose specific form is not yet built.
 * Quality report is the first to land; the rest get this placeholder.
 */
export function PlaceholderForm({ type }: { type: SubmissionType }) {
  return (
    <Card>
      <CardContent className="space-y-3 p-6">
        <h2 className="text-sm font-semibold">
          {type} form not yet implemented
        </h2>
        <p className="text-sm text-muted-foreground">
          The quality report form has landed first as the pattern. The other
          seven submission flows ({type}) will be built next, reusing the same
          shell and component primitives.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button asChild variant="outline">
            <Link to="/compliance">Back to compliance & accreditation</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
