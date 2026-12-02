/**
 * Chat history grouped by day for the sidebar: Today, Yesterday,
 * Earlier. Pure, so the grouping can be tested without the sidebar.
 * Days are local calendar days, and groups keep the order the chats
 * arrived in. Empty groups never appear.
 */

import type { Conversation } from "@/lib/types";

export type HistoryGroupLabel = "Today" | "Yesterday" | "Earlier";

export interface HistoryGroup {
  label: HistoryGroupLabel;
  conversations: Conversation[];
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function groupConversationsByDay(
  conversations: Conversation[],
  now: Date = new Date(),
): HistoryGroup[] {
  const today = startOfDay(now).getTime();
  const yesterday = today - 24 * 60 * 60 * 1000;
  const groups: HistoryGroup[] = [
    { label: "Today", conversations: [] },
    { label: "Yesterday", conversations: [] },
    { label: "Earlier", conversations: [] },
  ];
  for (const conversation of conversations) {
    const day = startOfDay(new Date(conversation.updatedAt)).getTime();
    if (day >= today) groups[0].conversations.push(conversation);
    else if (day >= yesterday) groups[1].conversations.push(conversation);
    else groups[2].conversations.push(conversation);
  }
  return groups.filter((group) => group.conversations.length > 0);
}
