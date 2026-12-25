export enum InboxNotificationType {
  CONTACT_RECEIVED = 'CONTACT_RECEIVED',
  USER_REGISTRATION_PENDING = 'USER_REGISTRATION_PENDING',
  ACCOUNT_APPROVED = 'ACCOUNT_APPROVED',
  FEED_PHOTO_PENDING = 'FEED_PHOTO_PENDING',
  FEED_PHOTO_APPROVED = 'FEED_PHOTO_APPROVED',
  FEED_PHOTO_REJECTED = 'FEED_PHOTO_REJECTED',
  FEED_COMMENT_PENDING = 'FEED_COMMENT_PENDING',
  FEED_COMMENT_APPROVED = 'FEED_COMMENT_APPROVED',
  FEED_COMMENT_REJECTED = 'FEED_COMMENT_REJECTED',
  IDEA_PENDING = 'IDEA_PENDING',
  IDEA_APPROVED = 'IDEA_APPROVED',
  COMMENT_RECEIVED = 'COMMENT_RECEIVED',
  FEEDBACK_RECEIVED = 'FEEDBACK_RECEIVED',
  VISIT_REPORT_SUBMITTED = 'VISIT_REPORT_SUBMITTED',
  ACCEPTED_CHRIST_REGISTERED = 'ACCEPTED_CHRIST_REGISTERED',
  INTEGRATION_CREATED = 'INTEGRATION_CREATED',
  CRIMINAL_RECORD_SUBMITTED = 'CRIMINAL_RECORD_SUBMITTED',
  TEAM_ASSIGNMENT_CHANGED = 'TEAM_ASSIGNMENT_CHANGED',
  EVENT_CREATED = 'EVENT_CREATED',
  EVENT_UPDATED = 'EVENT_UPDATED',
  EVENT_DELETED = 'EVENT_DELETED',
  PAGELA_REMINDER = 'PAGELA_REMINDER',
  VISIT_REPORT_REMINDER = 'VISIT_REPORT_REMINDER',
  PRODUCTION_COMPLETED = 'PRODUCTION_COMPLETED',
  SUBMITTED_FOR_REVIEW = 'SUBMITTED_FOR_REVIEW',
  RESUBMITTED_FOR_REVIEW = 'RESUBMITTED_FOR_REVIEW',
  CHANGES_REQUESTED = 'CHANGES_REQUESTED',
  STAGE_APPROVED = 'STAGE_APPROVED',
  PUBLISHED = 'PUBLISHED',
  GENERATION_COMPLETED = 'GENERATION_COMPLETED',
  GENERATION_FAILED = 'GENERATION_FAILED',
}

export enum InboxNotificationSource {
  PUBLIC_INTERACTION = 'PUBLIC_INTERACTION',
  FEED_MODERATION = 'FEED_MODERATION',
  CONTENT_MODERATION = 'CONTENT_MODERATION',
  COMMUNICATION = 'COMMUNICATION',
  SHELTER_OPERATION = 'SHELTER_OPERATION',
  EVENTS = 'EVENTS',
  REMINDERS = 'REMINDERS',
  ORFANATO_STUDIO = 'ORFANATO_STUDIO',
  CLUBINHO_LESSONS = 'CLUBINHO_LESSONS',
}

export enum InboxNotificationTargetKind {
  ADMIN_CONTACTS = 'ADMIN_CONTACTS',
  ADMIN_USERS = 'ADMIN_USERS',
  ADMIN_SHELTER_PHOTOS = 'ADMIN_SHELTER_PHOTOS',
  ADMIN_FEED_COMMENTS = 'ADMIN_FEED_COMMENTS',
  ADMIN_IDEAS_SECTIONS = 'ADMIN_IDEAS_SECTIONS',
  ADMIN_COMMENTS = 'ADMIN_COMMENTS',
  ADMIN_FEEDBACKS = 'ADMIN_FEEDBACKS',
  ADMIN_VISIT_REPORTS = 'ADMIN_VISIT_REPORTS',
  ADMIN_SHELTERED = 'ADMIN_SHELTERED',
  ADMIN_CRIMINAL_RECORDS = 'ADMIN_CRIMINAL_RECORDS',
  INTEGRATIONS_MANAGER = 'INTEGRATIONS_MANAGER',
  FEED_POST = 'FEED_POST',
  MEMBER_PHOTOS = 'MEMBER_PHOTOS',
  IDEAS_PAGE = 'IDEAS_PAGE',
  MEMBER_AREA = 'MEMBER_AREA',
  EVENTS_PAGE = 'EVENTS_PAGE',
  SHELTERED_AREA = 'SHELTERED_AREA',
  VISIT_REPORT_PENDINGS = 'VISIT_REPORT_PENDINGS',
  STUDIO_PACKAGE = 'STUDIO_PACKAGE',
  CLUBINHO_LESSON = 'CLUBINHO_LESSON',
}

export enum InboxStatusFilter {
  READ = 'READ',
  ALL = 'all',
  UNREAD = 'unread',
}

export interface InboxNotificationTargetDto {
  kind: InboxNotificationTargetKind;
  id: string;
  audience: string | null;
  stage: string | null;
}

export interface InboxNotificationDto {
  id: string;
  source: InboxNotificationSource;
  type: InboxNotificationType;
  title: string;
  preview: string;
  createdAt: string;
  readAt: string | null;
  target: InboxNotificationTargetDto;
}

export interface InboxNotificationsPageDto {
  items: InboxNotificationDto[];
  total: number;
  page: number;
  limit: number;
  unreadCount: number;
}

export interface InboxRecentDto {
  id: string;
  type: InboxNotificationType;
  createdAt: string;
}

export interface InboxSummaryDto {
  unreadCount: number;
  total: number;
  /** Chave opaca: muda em criação, leitura e exclusão. A lista só recarrega quando ela muda. */
  revision: string;
  recentUnread: InboxRecentDto[];
}

export interface InboxReadAllDto {
  updatedCount: number;
  summary: InboxSummaryDto;
}

export interface InboxListQuery {
  page: number;
  limit: number;
  status?: InboxStatusFilter;
  source?: InboxNotificationSource;
  search?: string;
}
export interface BulkInboxStatus {
  ids: string[];
  read: boolean;
}
export interface InboxDeleteDto {
  deletedCount: number;
  summary: InboxSummaryDto;
}
export interface CenterActions {
  busy: boolean;
  status: (ids: string[], read: boolean) => void;
  remove: (ids: string[]) => void;
  toggle: (item: InboxNotificationDto) => void;
}

export interface NotificationsFilterBarProps {
  role: import('@/store/slices/auth/authSlice').UserRole;
  query: InboxListQuery;
  sources: InboxNotificationSource[];
  change: (key: string, value: string) => void;
}

export interface NotificationCenterItemProps {
  role: NotificationsFilterBarProps['role'];
  item: InboxNotificationDto;
  checked: boolean;
  select: () => void;
  actions: CenterActions;
}

export interface NotificationsHeaderProps {
  summary?: InboxSummaryDto;
  read: () => void;
  clear: () => void;
  busy: boolean;
}

export interface NotificationsBulkBarProps {
  total: number;
  page: number;
  limit: number;
  ids: string[];
  selected: string[];
  select: (ids: string[]) => void;
  actions: CenterActions;
}

export interface BellPreviewSectionProps {
  showEmpty: boolean;
  data: InboxNotificationsPageDto | undefined;
  loading: boolean;
  failed: boolean;

  colors: { text: string; faint: string };
  onOpen: (notice: InboxNotificationDto) => void;

  onRetry: () => void;
}
