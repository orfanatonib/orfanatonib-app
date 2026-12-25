import {
  Box,
  Checkbox,
  IconButton,
  Stack,
  Typography,
  Tooltip,
  ButtonBase,
} from "@mui/material";
import { visuallyHidden } from "@mui/utils";
import { useNavigate } from "react-router-dom";
import DeleteOutline from "@mui/icons-material/DeleteOutline";
import DraftsOutlined from "@mui/icons-material/DraftsOutlined";
import MarkEmailUnreadOutlined from "@mui/icons-material/MarkEmailUnreadOutlined";
import ChevronRight from "@mui/icons-material/ChevronRight";
import { sourceIcons } from "../sourceIcons";
import { notificationPreview } from "../notificationPreview";
import { noticeDate, relativeTime, notificationRoute } from "../utils";
import type { NotificationCenterItemProps } from "../types";

export function NotificationCenterItem({
  role,
  item,
  checked,
  select,
  actions,
}: NotificationCenterItemProps) {
  const navigate = useNavigate();
  const route = notificationRoute(item.type, item.target);
  const { Icon, bg, color } = sourceIcons[item.source];
  const toggle = item.readAt ? "Marcar como não lida" : "Marcar como lida";
  const open = () => {
    if (!route) return;
    if (!item.readAt) actions.toggle(item);
    navigate(route);
  };
  return (
    <Box
      component="article"
      data-testid="notifications-center-item"
      data-unread={!item.readAt}
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "40px minmax(0,1fr)",
          sm: "44px minmax(0,1fr) auto",
        },
        alignItems: "center",
        pl: { sm: 1 },
        pr: 1,
        py: { xs: 1, sm: 1.5 },
        borderTop: "1px solid #e7ebe8",
        bgcolor: checked ? "#fff4bc" : item.readAt ? "white" : "#fffdf4",
        "&:hover": { bgcolor: checked ? "#fff4bc" : "#f5f7f6" },
      }}
    >
      <Checkbox
        data-testid="notifications-select-item"
        inputProps={{ "aria-label": "Selecionar " + item.title }}
        checked={checked}
        onChange={select}
      />
      <ButtonBase
        component="div"
        disabled={!route || actions.busy}
        onClick={open}
        data-testid="notifications-open"
        aria-label={"Abrir " + item.title}
        sx={{
          justifyContent: "flex-start",
          gap: 1.75,
          textAlign: "left",
          borderRadius: 2,
          py: 0.5,
          pl: 1,
          pr: 1,
          minHeight: 56,
          "&.Mui-focusVisible": { outline: "2px solid #977500" },
        }}
      >
        <Box
          sx={{
            position: "relative",
            display: { xs: "none", sm: "grid" },
            placeItems: "center",
            flexShrink: 0,
            width: 42,
            height: 42,
            color,
            bgcolor: bg,
            borderRadius: "14px",
          }}
        >
          <Icon />
          {!item.readAt && (
            <Box
              sx={{
                position: "absolute",
                top: -2,
                right: -2,
                width: 12,
                height: 12,
                borderRadius: "50%",
                bgcolor: "#e3ac00",
                border: "2px solid white",
              }}
            />
          )}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
          <Typography
            sx={{
              fontWeight: item.readAt ? 500 : 700,
              color: item.readAt ? "#525c58" : "#17201c",
              fontSize: 16,
              lineHeight: 1.35,
            }}
          >
            {item.title}
          </Typography>
          <Typography
            component="div"
            sx={{ fontSize: 13.5, color: "#616d68", mt: 0.45 }}
          >
            {notificationPreview(item, role)}
          </Typography>
        </Box>
        <Tooltip
          title={
            noticeDate(item.createdAt) +
            (item.readAt
              ? " — Lida em " + noticeDate(item.readAt)
              : " — Não lida")
          }
        >
          <Typography
            component="span"
            sx={{ fontSize: 13, color: "#68716d", whiteSpace: "nowrap" }}
          >
            {relativeTime(item.createdAt, Date.now())}
          </Typography>
        </Tooltip>
      </ButtonBase>
      <Stack
        direction="row"
        sx={{ gridColumn: { xs: 2, sm: 3 }, justifyContent: "flex-end" }}
      >
        <Tooltip title={toggle}>
          <IconButton
            data-testid="notifications-toggle-read"
            aria-label={toggle}
            disabled={actions.busy}
            onClick={() => actions.toggle(item)}
          >
            <Box component="span" sx={visuallyHidden}>
              {toggle}
            </Box>
            {item.readAt ? <MarkEmailUnreadOutlined /> : <DraftsOutlined />}
          </IconButton>
        </Tooltip>
        <Tooltip title="Excluir">
          <IconButton
            data-testid="notifications-delete"
            aria-label="Excluir"
            disabled={actions.busy}
            onClick={() => actions.remove([item.id])}
            sx={{ "&:hover": { color: "error.dark", bgcolor: "#ffefef" } }}
          >
            <DeleteOutline />
          </IconButton>
        </Tooltip>
        {route && (
          <Tooltip title="Abrir">
            <IconButton
              aria-label="Abrir"
              disabled={actions.busy}
              onClick={open}
            >
              <ChevronRight />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
    </Box>
  );
}
