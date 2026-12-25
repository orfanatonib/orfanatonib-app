import type { BellPreviewSectionProps } from "../types";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
} from "@mui/material";
import { useSelector } from "react-redux";
import type { RootState } from "@/store/slices";
import { notificationPreview } from "../notificationPreview";
import { NOTIFICATIONS_PREVIEW_LIMIT, NOTIFICATIONS_TEXTS } from "../constants";

import { relativeTime } from "../utils";

/** Os avisos da caixa de entrada dentro do sininho: prévia com até quatro avisos. */
export function BellPreviewSection({
  data,
  showEmpty,
  loading,
  failed,
  colors,
  onOpen,
  onRetry,
}: BellPreviewSectionProps) {
  const role = useSelector((state: RootState) => state.auth.user?.role);
  const items = data?.items.slice(0, NOTIFICATIONS_PREVIEW_LIMIT) ?? [];
  const now = Date.now();

  return (
    <Box data-testid="notifications-inbox" sx={{ px: 1 }}>
      {loading && items.length === 0 && (
        <Stack
          alignItems="center"
          sx={{ py: 2 }}
          data-testid="notifications-inbox-loading"
        >
          <CircularProgress size={20} />
        </Stack>
      )}

      {failed && (
        <Alert
          severity="error"
          data-testid="notifications-inbox-error"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={onRetry}
              sx={{ minHeight: 44 }}
            >
              {NOTIFICATIONS_TEXTS.retry}
            </Button>
          }
          sx={{ mx: 1, my: 0.5 }}
        >
          {NOTIFICATIONS_TEXTS.error}
        </Alert>
      )}

      {showEmpty && !loading && !failed && items.length === 0 && (
        <Typography
          variant="body2"
          sx={{ color: colors.faint, px: 2, py: 2, textAlign: "center" }}
          data-testid="notifications-inbox-empty"
        >
          {NOTIFICATIONS_TEXTS.empty}
        </Typography>
      )}

      <Stack
        component="ul"
        spacing={0.5}
        sx={{ listStyle: "none", m: 0, p: 0 }}
      >
        {items.map((notice) => {
          const unread = notice.readAt === null;
          return (
            <Box component="li" key={notice.id}>
              <Box
                component="button"
                type="button"
                onClick={() => onOpen(notice)}
                aria-label={NOTIFICATIONS_TEXTS.openLabel(notice.title)}
                data-testid="notifications-inbox-item"
                data-unread={unread}
                sx={{
                  all: "unset",
                  boxSizing: "border-box",
                  display: "block",
                  width: "100%",
                  minHeight: 44,
                  px: 1.5,
                  py: 1,
                  borderRadius: 1.5,
                  cursor: "pointer",
                  bgcolor: unread ? "rgba(255, 255, 0, 0.08)" : "transparent",
                  "&:hover, &:focus-visible": {
                    bgcolor: "rgba(255, 255, 0, 0.16)",
                  },
                  "&:focus-visible": {
                    outline: "2px solid",
                    outlineColor: colors.text,
                  },
                }}
              >
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  flexWrap="nowrap"
                  useFlexGap
                >
                  {unread && (
                    <Box
                      component="span"
                      role="img"
                      aria-label={NOTIFICATIONS_TEXTS.unreadLabel}
                      sx={{
                        flexShrink: 0,
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        bgcolor: "error.main",
                      }}
                    />
                  )}
                  <Typography
                    noWrap
                    variant="body2"
                    sx={{ color: colors.text, fontWeight: unread ? 700 : 400 }}
                  >
                    {notice.title}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ flexShrink: 0, color: colors.faint, ml: "auto" }}
                  >
                    {relativeTime(notice.createdAt, now)}
                  </Typography>
                </Stack>
                <Typography
                  noWrap
                  variant="body2"
                  sx={{
                    color: colors.text,
                    mt: 0.5,
                    overflowWrap: "anywhere",
                    fontWeight: unread ? 600 : 400,
                  }}
                >
                  {notificationPreview(notice, role)}
                </Typography>
              </Box>
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}
