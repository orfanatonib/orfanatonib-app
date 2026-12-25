import {
  NOTIFICATIONS_BADGE_MAX,
  NOTIFICATIONS_CENTER_PAGE_SIZE,
  NOTIFICATIONS_MAX_RETRIES,
  NOTIFICATIONS_RETRY_BASE_MS,
  NOTIFICATIONS_RETRY_MAX_MS,
  NOTIFICATIONS_ROUTES,
  NOTIFICATIONS_SUMMARY_HIDDEN_POLL_MS,
  NOTIFICATIONS_SUMMARY_POLL_MS,
  NOTIFICATIONS_TERMINAL_STATUSES,
} from "./constants";
import {
  InboxStatusFilter,
  type InboxNotificationSource,
  InboxNotificationTargetKind,
  InboxNotificationType,
  type InboxNotificationTargetDto,
} from "./types";

/** Falha que não adianta repetir (sessão, permissão, recurso desligado ou ausente). */
export function isTerminalStatus(status: number | null): boolean {
  return status !== null && NOTIFICATIONS_TERMINAL_STATUSES.includes(status);
}

export function shouldRetryNotifications(
  failureCount: number,
  status: number | null,
): boolean {
  if (isTerminalStatus(status)) return false;
  return failureCount < NOTIFICATIONS_MAX_RETRIES;
}

/** 2 s, 4 s, 8 s… até 30 s. */
export function notificationsRetryDelay(attempt: number): number {
  return Math.min(
    NOTIFICATIONS_RETRY_BASE_MS * 2 ** Math.max(0, attempt),
    NOTIFICATIONS_RETRY_MAX_MS,
  );
}

/** Intervalo do polling do resumo; `false` para de consultar (falha terminal). */
export function summaryPollInterval(input: {
  visible: boolean;
  stopped: boolean;
}): number | false {
  if (input.stopped) return false;
  return input.visible
    ? NOTIFICATIONS_SUMMARY_POLL_MS
    : NOTIFICATIONS_SUMMARY_HIDDEN_POLL_MS;
}

/** Contador do sino: avisos não lidos + pendências de presença/relatórios/perfil. */
export function bellCount(unread: number, pending: number): number {
  return Math.max(0, unread) + Math.max(0, pending);
}

export function badgeText(count: number): string {
  return count > NOTIFICATIONS_BADGE_MAX
    ? `${NOTIFICATIONS_BADGE_MAX}+`
    : String(count);
}

const REVIEW_TYPES: readonly InboxNotificationType[] = [
  InboxNotificationType.SUBMITTED_FOR_REVIEW,
  InboxNotificationType.RESUBMITTED_FOR_REVIEW,
];

/**
 * Para onde o aviso leva. A API nunca manda URL: a rota sai do tipo do destino. `null` = sem tela
 * para abrir (o aviso continua na lista; só não navega).
 *  - Estúdio Orfanato, envio/reenvio para revisão → tela de revisão da categoria; os demais → produção.
 *  - Estúdio Clubinho: as telas de lição ainda não têm rota neste app, então não navega.
 */
export function notificationRoute(
  type: InboxNotificationType,
  target: InboxNotificationTargetDto,
): string | null {
  switch (target.kind) {
    case InboxNotificationTargetKind.ADMIN_CONTACTS:
      return `/adm/contatos`;
    case InboxNotificationTargetKind.ADMIN_USERS:
      return `/adm/usuarios`;
    case InboxNotificationTargetKind.ADMIN_SHELTER_PHOTOS:
      return `/adm/fotos-abrigos`;
    case InboxNotificationTargetKind.ADMIN_FEED_COMMENTS:
      return `/adm/comentarios-feed`;
    case InboxNotificationTargetKind.ADMIN_IDEAS_SECTIONS:
      return `/adm/ideias-compartilhadas`;
    case InboxNotificationTargetKind.ADMIN_COMMENTS:
      return `/adm/comentarios`;
    case InboxNotificationTargetKind.ADMIN_FEEDBACKS:
      return `/adm/feedbacks`;
    case InboxNotificationTargetKind.ADMIN_VISIT_REPORTS:
      return `/adm/relatorios-visita`;
    case InboxNotificationTargetKind.ADMIN_SHELTERED:
      return `/adm/acolhidos`;
    case InboxNotificationTargetKind.ADMIN_CRIMINAL_RECORDS:
      return `/adm/antecedentes`;
    case InboxNotificationTargetKind.INTEGRATIONS_MANAGER:
      return `/area-do-membro/integracoes`;
    case InboxNotificationTargetKind.FEED_POST:
      return `/feed-ministerio-orfanatos-nib#publicacao-feed-${target.id}`;
    case InboxNotificationTargetKind.MEMBER_PHOTOS:
      return `/area-do-membro/imagens-abrigo`;
    case InboxNotificationTargetKind.IDEAS_PAGE:
      return `/area-do-membro/ideias/${target.id}`;
    case InboxNotificationTargetKind.MEMBER_AREA:
      return `/area-do-membro`;
    case InboxNotificationTargetKind.EVENTS_PAGE:
      return `/eventos`;
    case InboxNotificationTargetKind.SHELTERED_AREA:
      return `/area-dos-acolhidos`;
    case InboxNotificationTargetKind.VISIT_REPORT_PENDINGS:
      return `/adm/relatorios/pendencias`;
    case InboxNotificationTargetKind.STUDIO_PACKAGE:
      break;
    default:
      return null;
  }
  const base = REVIEW_TYPES.includes(type)
    ? `${NOTIFICATIONS_ROUTES.studioReview}/${target.id}`
    : `${NOTIFICATIONS_ROUTES.studioPackage}/${target.id}`;
  const params = new URLSearchParams();
  if (target.audience) params.set("audience", target.audience);
  if (target.stage) params.set("stage", target.stage);
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

/** "agora", "há 5 min", "há 3 h", "há 2 d" ou a data, para avisos mais antigos. */
export function relativeTime(iso: string, now: number): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "";
  const diff = Math.max(0, now - time);
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `há ${days} d`;
  return new Date(time).toLocaleDateString("pt-BR");
}

export function centerQuery(
  params: URLSearchParams,
  sources: InboxNotificationSource[],
) {
  const status =
    Object.values(InboxStatusFilter).find(
      (v) => v.toUpperCase() === params.get("status")?.toUpperCase(),
    ) ?? InboxStatusFilter.ALL;
  const source = sources.find((v) => v === params.get("source"));
  const page = Number(params.get("page"));
  return {
    status,
    source,
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    limit: NOTIFICATIONS_CENTER_PAGE_SIZE,
    search: params.get("q")?.trim().slice(0, 100) || undefined,
  };
}
export function noticeDate(value: string) {
  return new Date(value).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}
