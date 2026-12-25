import { Container } from "@mui/material";
import { useSelector } from "react-redux";
import type { RootState } from "@/store/slices";
import { UserRole } from "@/store/slices/auth/authSlice";
import ProtectedRoute from "@/components/ProtectedRoute/ProtectedRoute";
import { flaggedElement } from "./flaggedElement";
import * as Pages from "./lazyPages";
import { Routes, Route } from "react-router-dom";
import NotFoundPage from "@/pages/NotFound/NotFoundPage";
import { FeatureFlagKeys, useVisibleRoutes } from "@/features/feature-flags";
import { renderAdminRoutes } from "./adminRoutes";
import { renderDynamicRoutes } from "./dynamicRoutes";
import { renderMemberRoutes } from "./memberRoutes";
import { renderPublicRoutes } from "./publicRoutes";

interface AppRoutesProps {
  isAuthenticated: boolean;
}

/** Árvore de rotas do app: cada página é carregada sob demanda (`React.lazy` + esqueleto). */
export default function AppRoutes({ isAuthenticated }: AppRoutesProps) {
  // Página de tipo desligado (flag) não vira rota: cai no 404.
  const member = useSelector(
    (state: RootState) => state.auth.user?.role === UserRole.MEMBER,
  );
  const dynamicRoutes = useVisibleRoutes();

  return (
    <Routes>
      {renderPublicRoutes()}
      {renderMemberRoutes()}
      {member && (
        <Route
          element={
            <ProtectedRoute
              requiredRole={UserRole.MEMBER}
              adminBypass={false}
            />
          }
        >
          <Route
            path="/adm/presenca/pendencias"
            element={flaggedElement(
              FeatureFlagKeys.ATTENDANCE_CONTROL,
              <Container maxWidth="sm" sx={{ py: 3 }}>
                <Pages.PendingAttendancePage />
              </Container>,
            )}
          />
        </Route>
      )}
      {renderAdminRoutes()}
      {renderDynamicRoutes(dynamicRoutes, isAuthenticated)}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
