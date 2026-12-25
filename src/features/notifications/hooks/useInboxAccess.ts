import { useSelector } from "react-redux";
import { FeatureFlagKeys, useIsFeatureEnabled } from "@/features/feature-flags";
import type { RootState } from "@/store/slices";
import { UserRole } from "@/store/slices/auth/authSlice";

export interface InboxAccess {
  /** Quem é o dono do cache; `null` sem sessão. */
  userId: string | null;
  enabled: boolean;
}

export function useInboxAccess(): InboxAccess {
  const { user, isAuthenticated, initialized } = useSelector(
    (state: RootState) => state.auth,
  );
  const flagOn = useIsFeatureEnabled(FeatureFlagKeys.NOTIFICATION_CENTER);
  const userId = isAuthenticated && user ? user.id : null;
  const enabled =
    initialized &&
    Boolean(userId) &&
    flagOn &&
    !!user &&
    [UserRole.ADMIN, UserRole.LEADER, UserRole.MEMBER].includes(user.role) &&
    user.active !== false;
  return { userId, enabled };
}
