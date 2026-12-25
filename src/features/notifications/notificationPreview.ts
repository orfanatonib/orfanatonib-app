import { NOTIFICATION_SOURCE_LABELS, SOURCE_LABELS_BY_ROLE } from "./constants";
import type {
  InboxNotificationDto,
  NotificationsFilterBarProps,
} from "./types";

export function notificationPreview(
  { source, preview }: InboxNotificationDto,
  role?: NotificationsFilterBarProps["role"],
) {
  const original = NOTIFICATION_SOURCE_LABELS[source];
  const label = role ? SOURCE_LABELS_BY_ROLE[role][source] : original;
  if (!preview || preview === original) return label;
  const detail = preview.startsWith(original + " · ")
    ? preview.slice(original.length + 3)
    : preview;
  return label + " · " + detail;
}
