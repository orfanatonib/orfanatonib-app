export interface BannerSectionProps {
  showWeekBanner: boolean;
  showMeditationBanner: boolean;
}

export interface MemberContentProps {
  userName?: string;
}

export interface IdeasSharingBannerProps {
  variant?: 'full' | 'compact';
  forceColumnLayout?: boolean;
}

export type InformativeBannerProps = Record<string, never>;

export interface SectionCardProps {
  icon: React.ReactNode;
  title: string;
  items: string[];
}

export interface MemberAreaState {
  loading: boolean;
  showWeek: boolean;
  showMeditation: boolean;
}

export * from './navigation';
export * from './gallery';

export interface MemberQuickActionsProps {
  references: readonly string[];
}
