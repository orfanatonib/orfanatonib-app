import {
  InboxStatusFilter,
  InboxNotificationSource as Source,
  InboxNotificationType,
} from "./types";

export const NOTIFICATIONS_ENDPOINT = "/notifications/me";

/** Resumo: aba visível consulta a cada 30 s; aba escondida, a cada 2 min. */
export const NOTIFICATIONS_SUMMARY_POLL_MS = 30_000;
export const NOTIFICATIONS_SUMMARY_HIDDEN_POLL_MS = 120_000;
export const NOTIFICATIONS_SUMMARY_STALE_MS = 15_000;
export const NOTIFICATIONS_PREVIEW_LIMIT = 4;
export const NOTIFICATIONS_CENTER_PAGE_SIZE = 15;
export const SEARCH_DELAY_MS = 300;

/** Backoff exponencial limitado das consultas que falham. */
export const NOTIFICATIONS_MAX_RETRIES = 3;
export const NOTIFICATIONS_RETRY_BASE_MS = 2_000;
export const NOTIFICATIONS_RETRY_MAX_MS = 30_000;
/** Falhas que não adiantam repetir (sessão, permissão, flag desligada): o polling para. */
export const NOTIFICATIONS_TERMINAL_STATUSES: readonly number[] = [
  401, 403, 404,
];

export const NOTIFICATIONS_BADGE_MAX = 99;

/** Rotas do Estúdio Orfanato (as telas já existem no app). */
export const NOTIFICATIONS_ROUTES = {
  studioPackage: "/adm/estudio/pacotes",
  studioReview: "/adm/estudio/revisao",
} as const;

export const NOTIFICATIONS_TEXTS = {
  empty: "Tudo em dia por aqui.",
  loading: "Carregando avisos…",
  error: "Não foi possível carregar os avisos.",
  retry: "Tentar novamente",

  unreadLabel: "Não lido",
  openLabel: (title: string) => `Abrir aviso: ${title}`,
} as const;

export const NOTIFICATION_SOURCE_LABELS: Record<Source, string> = {
  [Source.CONTENT_MODERATION]: "Moderação de conteúdo",
  [Source.COMMUNICATION]: "Comunicação",
  [Source.SHELTER_OPERATION]: "Operações dos abrigos",
  [Source.EVENTS]: "Agenda",
  [Source.REMINDERS]: "Lembretes",
  [Source.ORFANATO_STUDIO]: "Estúdio Orfanato",
  [Source.CLUBINHO_LESSONS]: "Estúdio Clubinho",
  [Source.PUBLIC_INTERACTION]: "Interações públicas",
  [Source.FEED_MODERATION]: "Feed",
};

/** Cor da etiqueta de cada tipo (MUI Chip). */
export const NOTIFICATION_TYPE_COLORS: Partial<
  Record<
    InboxNotificationType,
    "default" | "info" | "success" | "warning" | "error"
  >
> = {
  [InboxNotificationType.PRODUCTION_COMPLETED]: "info",
  [InboxNotificationType.SUBMITTED_FOR_REVIEW]: "info",
  [InboxNotificationType.RESUBMITTED_FOR_REVIEW]: "info",
  [InboxNotificationType.CHANGES_REQUESTED]: "warning",
  [InboxNotificationType.STAGE_APPROVED]: "success",
  [InboxNotificationType.PUBLISHED]: "success",
  [InboxNotificationType.GENERATION_COMPLETED]: "default",
  [InboxNotificationType.GENERATION_FAILED]: "error",
};
export const STATUS_LABELS = {
  [InboxStatusFilter.ALL]: "Todas",
  [InboxStatusFilter.UNREAD]: "Não lidas",
  [InboxStatusFilter.READ]: "Lidas",
};
export const PERSONAL_SOURCES = [
  Source.SHELTER_OPERATION,
  Source.FEED_MODERATION,
  Source.CONTENT_MODERATION,
  Source.EVENTS,
];
export const ROLE_SOURCES = {
  admin: [
    Source.PUBLIC_INTERACTION,
    ...PERSONAL_SOURCES,
    Source.COMMUNICATION,
    Source.ORFANATO_STUDIO,
    Source.CLUBINHO_LESSONS,
  ],
  leader: [...PERSONAL_SOURCES, Source.REMINDERS, Source.PUBLIC_INTERACTION],
  member: [...PERSONAL_SOURCES, Source.PUBLIC_INTERACTION],
};

export const SOURCE_LABELS_BY_ROLE = {
  admin: {
    ...NOTIFICATION_SOURCE_LABELS,
    [Source.PUBLIC_INTERACTION]: "Visitantes e cadastros",
    [Source.FEED_MODERATION]: "Moderação do Feed",
    [Source.CONTENT_MODERATION]: "Ideias & Comentários",
    [Source.COMMUNICATION]: "Avaliações",
    [Source.SHELTER_OPERATION]: "Operação dos Abrigos",
    [Source.EVENTS]: "Eventos",
  },
  leader: {
    ...NOTIFICATION_SOURCE_LABELS,
    [Source.SHELTER_OPERATION]: "Abrigos & Equipes",
    [Source.CONTENT_MODERATION]: "Minhas ideias",
    [Source.PUBLIC_INTERACTION]: "Minha conta",
    [Source.EVENTS]: "Eventos",
  },
  member: {
    ...NOTIFICATION_SOURCE_LABELS,
    [Source.SHELTER_OPERATION]: "Minha Equipe",
    [Source.CONTENT_MODERATION]: "Minhas ideias",
    [Source.PUBLIC_INTERACTION]: "Minha conta",
    [Source.EVENTS]: "Eventos",
  },
};
