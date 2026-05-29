import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { findAccountById, findSiteById } from "@/lib/data";
import type { SubmissionScope } from "@/types";

const QUARTERS = ["Q1", "Q2", "Q3", "Q4"] as const;
type Quarter = (typeof QUARTERS)[number];

interface Indicator {
  key: string;
  label: string;
  description: string;
}

const INDICATORS: Indicator[] = [
  {
    key: "safety",
    label: "Safety compliance",
    description:
      "Adherence to WHS standards, incident reporting, hazard controls.",
  },
  {
    key: "environment",
    label: "Environmental management",
    description:
      "Environmental impact monitoring, waste handling, remediation actions.",
  },
  {
    key: "workforce",
    label: "Workforce training",
    description:
      "Mandatory certifications, ongoing professional development, induction completion.",
  },
  {
    key: "quality",
    label: "Quality assurance",
    description:
      "Process audits, defect tracking, corrective action follow-through.",
  },
  {
    key: "documentation",
    label: "Documentation completeness",
    description:
      "Recordkeeping, regulator-facing reports, contractual evidence files.",
  },
];

/**
 * Quality report form. First of the eight submission forms to be built.
 * Per the locked design, Quality report outcomes drive the parent ACCO's
 * rating; this form is the entry point.
 *
 * Submit is a stub: no real persistence in the prototype. On submit, opens a
 * confirmation modal and navigates back to /compliance.
 */
export function QualityReportForm({
  scopeType,
  scopeId,
}: {
  scopeType: SubmissionScope;
  scopeId: string;
}) {
  const navigate = useNavigate();

  const scopeName = useMemo(() => {
    if (scopeType === "BRCH") return findSiteById(scopeId)?.name;
    return findAccountById(scopeId)?.name;
  }, [scopeType, scopeId]);

  const now = new Date();
  const defaultYear = now.getFullYear();
  const defaultQuarter: Quarter = QUARTERS[Math.floor(now.getMonth() / 3)];

  const [quarter, setQuarter] = useState<Quarter>(defaultQuarter);
  const [year, setYear] = useState<string>(String(defaultYear));
  const [subject, setSubject] = useState<string>(
    scopeName
      ? `${defaultQuarter} ${defaultYear} quality report - ${scopeName}`
      : `${defaultQuarter} ${defaultYear} quality report`,
  );
  const [indicators, setIndicators] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const i of INDICATORS) init[i.key] = 0;
    return init;
  });
  const [narrative, setNarrative] = useState("");
  const [notes, setNotes] = useState("");

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [draftSavedOpen, setDraftSavedOpen] = useState(false);

  const allRated = INDICATORS.every((i) => indicators[i.key] > 0);
  const canSubmit = allRated && subject.trim().length > 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSubmit) setConfirmOpen(true);
      }}
      className="space-y-4"
    >
      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="text-sm font-semibold">Reporting period</div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Quarter" htmlFor="quarter">
              <select
                id="quarter"
                value={quarter}
                onChange={(e) => {
                  const q = e.target.value as Quarter;
                  setQuarter(q);
                  setSubject(
                    scopeName
                      ? `${q} ${year} quality report - ${scopeName}`
                      : `${q} ${year} quality report`,
                  );
                }}
                className={selectClass}
              >
                {QUARTERS.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Year" htmlFor="year">
              <Input
                id="year"
                inputMode="numeric"
                value={year}
                onChange={(e) => {
                  setYear(e.target.value);
                  setSubject(
                    scopeName
                      ? `${quarter} ${e.target.value} quality report - ${scopeName}`
                      : `${quarter} ${e.target.value} quality report`,
                  );
                }}
              />
            </Field>
            <div className="hidden sm:block" aria-hidden />
            <div className="sm:col-span-3">
              <Field label="Subject" htmlFor="subject">
                <Input
                  id="subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                />
              </Field>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-4">
          <div>
            <div className="text-sm font-semibold">Quality indicators</div>
            <div className="text-xs text-muted-foreground">
              Self-assess each indicator on a 1-5 scale. NBIR reviewers may
              revise scores during assessment.
            </div>
          </div>
          <div className="space-y-3">
            {INDICATORS.map((i) => (
              <IndicatorRow
                key={i.key}
                indicator={i}
                value={indicators[i.key]}
                onChange={(v) =>
                  setIndicators((prev) => ({ ...prev, [i.key]: v }))
                }
              />
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-4">
          <div className="text-sm font-semibold">Self-assessment narrative</div>
          <Field label="Summary" htmlFor="narrative">
            <Textarea
              id="narrative"
              value={narrative}
              onChange={(e) => setNarrative(e.target.value)}
              placeholder="Describe the period's quality outcomes, notable changes, and any corrective actions taken."
              className="min-h-32"
            />
          </Field>
          <Field label="Internal notes (optional)" htmlFor="notes">
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Visible to NBIR. Use this for context that does not fit elsewhere."
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-1.5 p-4">
          <div className="text-sm font-semibold">Supporting documents</div>
          <p className="text-xs text-muted-foreground">
            Document attachments are not yet wired up in the prototype. When
            implemented, you will be able to attach PDFs, photographs, and
            audit logs here.
          </p>
        </CardContent>
      </Card>

      <div className="sticky bottom-0 -mx-6 border-t bg-background/80 px-6 py-4 backdrop-blur">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="ghost" onClick={() => navigate("/compliance")}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setDraftSavedOpen(true)}
          >
            Save as draft
          </Button>
          <Button type="submit" disabled={!canSubmit}>
            Submit to NBIR
          </Button>
        </div>
        {!canSubmit && (
          <p className="mt-2 text-right text-xs text-muted-foreground">
            Score every indicator and set a subject to enable submission.
          </p>
        )}
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit to NBIR?</DialogTitle>
            <DialogDescription>
              Once submitted, this quality report will move to the Under review
              queue and you will be notified of any required follow-up actions.
              Persistence is not yet wired in the prototype.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-row items-center justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Not yet
            </Button>
            <Button
              onClick={() => {
                setConfirmOpen(false);
                navigate("/compliance");
              }}
            >
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={draftSavedOpen} onOpenChange={setDraftSavedOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Draft saved</DialogTitle>
            <DialogDescription>
              In the prototype, drafts are not yet persisted. When wired up,
              you will be able to resume this submission from the "All
              submissions" table.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-row items-center justify-end gap-2">
            <Button variant="outline" onClick={() => setDraftSavedOpen(false)}>
              Keep editing
            </Button>
            <Button
              onClick={() => {
                setDraftSavedOpen(false);
                navigate("/compliance");
              }}
            >
              Back to compliance
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}

const selectClass =
  "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

function IndicatorRow({
  indicator,
  value,
  onChange,
}: {
  indicator: Indicator;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="rounded-md border bg-card/60 p-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1 min-w-[12rem]">
          <div className="text-sm font-medium">{indicator.label}</div>
          <div className="text-xs text-muted-foreground">
            {indicator.description}
          </div>
        </div>
        <div className="flex items-center gap-1" role="radiogroup" aria-label={indicator.label}>
          {[1, 2, 3, 4, 5].map((n) => {
            const active = value === n;
            return (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChange(n)}
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-md border text-sm tabular-nums",
                  active
                    ? "border-foreground bg-foreground text-background font-semibold"
                    : "border-input bg-background text-muted-foreground hover:bg-accent",
                )}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
