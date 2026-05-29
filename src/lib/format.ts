/**
 * Formatting helpers shared by the UI.
 */

import type { ComplianceStatus, SubmissionStatus } from "@/types";

/**
 * Relative time string. "5 minutes ago", "3 days ago", "2 weeks ago".
 * Takes an ISO date string. "now" defaults to the current time.
 */
export function relativeTime(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const diffMs = now.getTime() - then.getTime();
  const seconds = Math.round(diffMs / 1000);
  if (seconds < 60) return `${Math.max(seconds, 0)}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.round(days / 7);
  if (weeks < 5) return `${weeks}w ago`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.round(days / 365);
  return `${years}y ago`;
}

/**
 * Format an ISO date for human reading. "15 Sep 2025".
 */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-AU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Submission status to Badge variant. Aligned to the locked status colours.
 */
export function submissionStatusVariant(
  status: SubmissionStatus,
): "info" | "warning" | "destructive" | "success" | "secondary" {
  switch (status) {
    case "Submitted":
    case "Under review":
      return "info";
    case "Action required":
      return "warning";
    case "Returned for correction":
      return "destructive";
    case "Approved":
      return "success";
    case "Closed":
      return "secondary";
  }
}

/**
 * Compliance status to Badge variant.
 */
export function complianceStatusVariant(
  status: ComplianceStatus,
): "success" | "warning" | "destructive" | "secondary" {
  switch (status) {
    case "Accredited":
      return "success";
    case "Suspended":
      return "warning";
    case "Lapsed":
    case "Revoked":
      return "destructive";
    case "Not Accredited":
      return "secondary";
  }
}
