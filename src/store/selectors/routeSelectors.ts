import { createSelector } from "@reduxjs/toolkit";
import { RootState } from "../slices";
import { MediaTargetType } from "../slices/types";
import { UserRole } from "../slices/auth/authSlice";

export const selectVideoRoutes = createSelector(
  [(state: RootState) => state.routes.routes],
  (routes) => routes.filter((r) => r.entityType === MediaTargetType.VideosPage),
);

export const selectIsAdmin = createSelector(
  [(state: RootState) => state.auth],
  (auth) => auth.isAuthenticated && auth.user?.role === UserRole.ADMIN,
);

export const selectIsMember = createSelector(
  [(state: RootState) => state.auth],
  (auth) => auth.isAuthenticated && auth.user?.role === UserRole.MEMBER,
);

export const selectIsLeader = createSelector(
  [(state: RootState) => state.auth],
  (auth) => auth.isAuthenticated && auth.user?.role === UserRole.LEADER,
);
