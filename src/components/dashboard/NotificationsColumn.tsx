import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { relativeTime } from "@/lib/format";

/**
 * Column 3: "Notifications".
 *
 * Single card, email-like feed. NBIR + system messages, not actionable on
 * their own but each can deep-link to a related submission/document later.
 *
 * Read/unread state is per-notification, persisted in localStorage. Mock data
 * inlined for now; when notifications become a first-class entity we'll
 * promote them into data/.
 */

interface Notification {
  id: string;
  sender: "NBIR" | "System";
  subject: string;
  snippet: string;
  sent_at: string;
}

const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: "N-001",
    sender: "NBIR",
    subject: "Quality assessment outcome recorded for National Civil Surveying",
    snippet:
      "The Q4 2025 quality assessment for ACCO-00015 has been finalised. Your group rating now reflects this outcome.",
    sent_at: "2026-05-26T09:14:00",
  },
  {
    id: "N-002",
    sender: "NBIR",
    subject: "Compliance Action raised: Brisbane Riverfront",
    snippet:
      "A response is required for the environmental impact review at BRCHO-00133 by 30 Jun 2026.",
    sent_at: "2026-05-22T11:02:00",
  },
  {
    id: "N-003",
    sender: "System",
    subject: "Quarterly reporting window opens 1 Jul 2026",
    snippet:
      "Financial Report submissions for FY2025-26 Q4 will accept lodgements from 1 July.",
    sent_at: "2026-05-20T08:00:00",
  },
  {
    id: "N-004",
    sender: "NBIR",
    subject: "Accreditation lapse warning: National Civil Surveying",
    snippet:
      "ACCO-00015 accreditation has lapsed. File an AR (Accreditation Renewal) submission within 60 days to restore Type A status.",
    sent_at: "2026-05-18T16:45:00",
  },
  {
    id: "N-005",
    sender: "System",
    subject: "Maintenance window: 2 Jun 2026, 22:00-23:00 AEST",
    snippet:
      "The portal will be intermittently unavailable for scheduled infrastructure maintenance.",
    sent_at: "2026-05-15T07:30:00",
  },
  {
    id: "N-006",
    sender: "NBIR",
    subject: "New compliance guideline published",
    snippet:
      "Guideline G-2026-04 covers updated environmental impact reporting requirements. Effective 1 Jul 2026.",
    sent_at: "2026-05-12T14:20:00",
  },
  {
    id: "N-007",
    sender: "NBIR",
    subject: "Funding Request approved: Capital upgrade, Parramatta depot",
    snippet:
      "FU-2026-0014 has been approved. Disbursement scheduled within 14 business days.",
    sent_at: "2026-05-08T10:10:00",
  },
  {
    id: "N-008",
    sender: "System",
    subject: "Welcome to the redesigned NBIR Gateway",
    snippet:
      "Your portal has been upgraded. Press Cmd+K at any time to search across your group.",
    sent_at: "2026-05-01T09:00:00",
  },
];

const STORAGE_KEY = "nbir.notifications.read";

function loadReadSet(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(arr);
  } catch {
    return new Set();
  }
}

function persistReadSet(set: Set<string>) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
}

export function NotificationsColumn() {
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadSet());

  useEffect(() => {
    persistReadSet(readIds);
  }, [readIds]);

  const unreadCount = MOCK_NOTIFICATIONS.filter((n) => !readIds.has(n.id)).length;

  const markAllRead = () => {
    setReadIds(new Set(MOCK_NOTIFICATIONS.map((n) => n.id)));
  };

  const markRead = (id: string) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  return (
    <Card>
      <CardContent className="space-y-1.5 p-3">
        <div className="flex items-center justify-between px-2 pb-2">
          <span className="text-xs text-muted-foreground">
            {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
          </span>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Mark all read
            </button>
          )}
        </div>
        <ul className="divide-y divide-border">
          {MOCK_NOTIFICATIONS.map((n) => {
            const isUnread = !readIds.has(n.id);
            return (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => markRead(n.id)}
                  className={cn(
                    "w-full text-left px-2 py-2 rounded-md hover:bg-accent",
                    isUnread && "bg-muted/40",
                  )}
                >
                  <div className="flex items-start gap-2">
                    {isUnread ? (
                      <span
                        className="mt-1.5 inline-block size-1.5 shrink-0 rounded-full bg-info"
                        aria-label="Unread"
                      />
                    ) : (
                      <span className="mt-1.5 inline-block size-1.5 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Badge
                            variant={n.sender === "NBIR" ? "info" : "secondary"}
                            className="shrink-0"
                          >
                            {n.sender}
                          </Badge>
                          <span
                            className={cn(
                              "truncate text-sm",
                              isUnread && "font-medium",
                            )}
                          >
                            {n.subject}
                          </span>
                        </div>
                        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                          {relativeTime(n.sent_at)}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {n.snippet}
                      </p>
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
