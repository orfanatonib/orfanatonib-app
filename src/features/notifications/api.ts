import api from "@/config/axiosConfig";
import { NOTIFICATIONS_ENDPOINT } from "./constants";
import type {
  InboxListQuery,
  BulkInboxStatus,
  InboxDeleteDto,
  InboxNotificationDto,
  InboxNotificationsPageDto,
  InboxReadAllDto,
  InboxSummaryDto,
} from "./types";

/*
 * A central mostra os próprios erros (estado de erro e "Tentar novamente"); o polling não pode gerar um
 * toast global a cada 30 segundos. Sessão expirada continua passando pelo refresh único do cliente Axios.
 */

export async function fetchInboxSummary(
  signal?: AbortSignal,
): Promise<InboxSummaryDto> {
  const { data } = await api.get<InboxSummaryDto>(
    `${NOTIFICATIONS_ENDPOINT}/summary`,
    {
      signal,
      skipAutoRetry: true,
      skipGlobalError: true,
    },
  );
  return data;
}

export async function fetchInboxNotifications(
  params: InboxListQuery,
  signal?: AbortSignal,
): Promise<InboxNotificationsPageDto> {
  const { data } = await api.get<InboxNotificationsPageDto>(
    NOTIFICATIONS_ENDPOINT,
    {
      params,
      signal,
      skipAutoRetry: true,
      skipGlobalError: true,
    },
  );
  return data;
}

export async function markInboxNotificationRead(
  id: string,
): Promise<InboxNotificationDto> {
  const { data } = await api.patch<InboxNotificationDto>(
    `${NOTIFICATIONS_ENDPOINT}/${id}/read`,
    undefined,
    {
      skipGlobalError: true,
    },
  );
  return data;
}

export async function markAllInboxNotificationsRead(): Promise<InboxReadAllDto> {
  const { data } = await api.patch<InboxReadAllDto>(
    `${NOTIFICATIONS_ENDPOINT}/read-all`,
    undefined,
    {
      skipGlobalError: true,
    },
  );
  return data;
}

export async function markUnread(id: string) {
  return (
    await api.patch<InboxNotificationDto>(
      NOTIFICATIONS_ENDPOINT + "/" + id + "/unread",
    )
  ).data;
}
export async function bulkStatus(body: BulkInboxStatus) {
  return (
    await api.post<InboxReadAllDto>(
      NOTIFICATIONS_ENDPOINT + "/bulk-status",
      body,
    )
  ).data;
}
export async function bulkDelete(ids: string[]) {
  return (
    await api.post<InboxDeleteDto>(NOTIFICATIONS_ENDPOINT + "/bulk-delete", {
      ids,
    })
  ).data;
}
export async function removeNotice(id: string) {
  return (await api.delete<InboxDeleteDto>(NOTIFICATIONS_ENDPOINT + "/" + id))
    .data;
}
export async function clearRead() {
  return (await api.delete<InboxDeleteDto>(NOTIFICATIONS_ENDPOINT + "/read"))
    .data;
}
