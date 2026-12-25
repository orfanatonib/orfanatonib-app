import { useQuery } from "@tanstack/react-query";

import { getHttpStatus } from "@/utils/apiError";
import { fetchInboxNotifications } from "../api";
import { NOTIFICATIONS_PREVIEW_LIMIT } from "../constants";
import { notificationKeys } from "../queryKeys";
import { type InboxSummaryDto } from "../types";
import { notificationsRetryDelay, shouldRetryNotifications } from "../utils";

export function useInboxPreview(
  userId: string | null,
  enabled: boolean,
  open: boolean,
  summary: InboxSummaryDto | undefined,
) {
  return useQuery({
    queryKey: [
      ...notificationKeys.lists(userId ?? ""),
      "preview",
      summary?.revision,
    ],
    enabled: enabled && open && Boolean(userId),
    queryFn: ({ signal }) =>
      fetchInboxNotifications(
        { page: 1, limit: NOTIFICATIONS_PREVIEW_LIMIT },
        signal,
      ),
    staleTime: 0,
    retry: (failureCount, error) =>
      shouldRetryNotifications(failureCount, getHttpStatus(error)),
    retryDelay: notificationsRetryDelay,
  });
}
