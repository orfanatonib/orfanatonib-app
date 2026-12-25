import { useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Collapse,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import ChatBubbleOutline from "@mui/icons-material/ChatBubbleOutline";
import CheckOutlined from "@mui/icons-material/CheckOutlined";
import CloseOutlined from "@mui/icons-material/CloseOutlined";
import { attendanceCardSx, attendanceColors } from "@/theme/attendance";
import { AttendanceType } from "../types";
import type { AttendanceMemberRowProps } from "../workspace.types";
import { ATTENDANCE_COMMENT_LIMIT, ATTENDANCE_TOUCH_SIZE } from "../constants";
import { getMemberInitials } from "../workspace.utils";

export default function AttendanceMemberRow({
  row,
  disabled,
  onTypeChange,
  onCommentChange,
}: AttendanceMemberRowProps) {
  const [showComment, setShowComment] = useState(Boolean(row.comment));
  const isPresent = row.type === AttendanceType.PRESENT;
  const isAbsent = row.type === AttendanceType.ABSENT;

  const accentColor = isPresent
    ? attendanceColors.presentSolid
    : isAbsent
      ? attendanceColors.absentSolid
      : attendanceColors.neutralBorder;

  const avatarBg = isPresent
    ? attendanceColors.presentBg
    : isAbsent
      ? attendanceColors.absentBg
      : attendanceColors.neutralBg;

  const avatarInk = isPresent
    ? attendanceColors.presentInk
    : isAbsent
      ? attendanceColors.absentInk
      : attendanceColors.neutralInk;

  const statusLabel =
    row.type === null
      ? "Aguardando marcação"
      : isPresent
        ? "Presença confirmada"
        : "Falta registrada";

  return (
    <Box
      data-testid={`team-attendance-member-${row.member.id}`}
      sx={{
        ...attendanceCardSx,
        p: { xs: 1.75, sm: 2 },
        borderLeft: "4px solid",
        borderLeftColor: accentColor,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        transition: "border-color 0.2s ease, box-shadow 0.2s ease",
        "&:hover": {
          boxShadow: "0 4px 14px rgba(23, 43, 77, 0.07)",
        },
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        gap={1.5}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
      >
        <Stack
          direction="row"
          spacing={1.5}
          alignItems="center"
          sx={{ minWidth: 0, flex: 1 }}
        >
          <Avatar
            aria-hidden="true"
            sx={{
              width: 40,
              height: 40,
              flexShrink: 0,
              bgcolor: avatarBg,
              color: avatarInk,
              fontSize: "0.85rem",
              fontWeight: 800,
              border: "1px solid",
              borderColor: isPresent
                ? attendanceColors.presentBorder
                : isAbsent
                  ? attendanceColors.absentBorder
                  : attendanceColors.border,
            }}
          >
            {getMemberInitials(row.member.name)}
          </Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              fontWeight={700}
              sx={{
                overflowWrap: "anywhere",
                color: attendanceColors.ink,
                lineHeight: 1.3,
              }}
            >
              {row.member.name}
            </Typography>
            <Stack
              direction="row"
              spacing={0.75}
              alignItems="center"
              sx={{ mt: 0.25 }}
            >
              <Box
                component="span"
                aria-hidden="true"
                sx={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  flexShrink: 0,
                  bgcolor: accentColor,
                }}
              />
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 600,
                  color: isPresent
                    ? attendanceColors.presentInk
                    : isAbsent
                      ? attendanceColors.absentInk
                      : attendanceColors.muted,
                }}
              >
                {statusLabel}
              </Typography>
            </Stack>
          </Box>
        </Stack>

        <ToggleButtonGroup
          value={row.type}
          exclusive
          disabled={disabled}
          aria-label={`Presença de ${row.member.name}`}
          onChange={(_, value: AttendanceType | null) =>
            value && onTypeChange(value)
          }
          sx={{
            flexShrink: 0,
            gap: 1,
            "& .MuiToggleButtonGroup-grouped": {
              border: "1px solid !important",
              borderColor: `${attendanceColors.neutralBorder} !important`,
              borderRadius: "10px !important",
              m: 0,
            },
            "& .MuiToggleButton-root": {
              flex: { xs: 1, sm: "initial" },
              minHeight: ATTENDANCE_TOUCH_SIZE,
              minWidth: { xs: 0, sm: 108 },
              px: 1.75,
              textTransform: "none",
              fontWeight: 700,
              gap: 0.75,
              color: attendanceColors.ink,
              bgcolor: attendanceColors.surface,
              transition: "all 0.15s ease",
            },
          }}
        >
          <ToggleButton
            value={AttendanceType.PRESENT}
            sx={{
              "&:hover": {
                bgcolor: attendanceColors.presentBg,
                borderColor: `${attendanceColors.presentSolid} !important`,
              },
              "&.Mui-selected": {
                bgcolor: `${attendanceColors.presentSolid} !important`,
                borderColor: `${attendanceColors.presentSolid} !important`,
                color: "#ffffff !important",
                "&:hover": {
                  bgcolor: `${attendanceColors.presentSolidHover} !important`,
                },
              },
            }}
          >
            <CheckOutlined fontSize="small" aria-hidden="true" />
            Presente
          </ToggleButton>
          <ToggleButton
            value={AttendanceType.ABSENT}
            sx={{
              "&:hover": {
                bgcolor: attendanceColors.absentBg,
                borderColor: `${attendanceColors.absentSolid} !important`,
              },
              "&.Mui-selected": {
                bgcolor: `${attendanceColors.absentSolid} !important`,
                borderColor: `${attendanceColors.absentSolid} !important`,
                color: "#ffffff !important",
                "&:hover": {
                  bgcolor: `${attendanceColors.absentSolidHover} !important`,
                },
              },
            }}
          >
            <CloseOutlined fontSize="small" aria-hidden="true" />
            Faltou
          </ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      <Box
        sx={{
          mt: 1,
          pt: 0.75,
          borderTop: "1px dashed",
          borderColor: attendanceColors.border,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
        }}
      >
        <Button
          type="button"
          size="small"
          disabled={disabled}
          data-testid={`team-attendance-comment-toggle-${row.member.id}`}
          startIcon={
            <ChatBubbleOutline
              sx={{ fontSize: "16px !important" }}
              aria-hidden="true"
            />
          }
          onClick={() => setShowComment((value) => !value)}
          aria-expanded={showComment}
          sx={{
            minHeight: ATTENDANCE_TOUCH_SIZE,
            px: 1.25,
            ml: -1.25,
            borderRadius: 1.5,
            textTransform: "none",
            fontWeight: 600,
            fontSize: "0.8125rem",
            color: row.comment
              ? attendanceColors.accent
              : attendanceColors.muted,
          }}
        >
          {showComment
            ? "Ocultar observação"
            : row.comment
              ? "Editar observação"
              : "Adicionar observação"}
        </Button>
        {!showComment && row.comment ? (
          <Typography
            variant="caption"
            color="text.secondary"
            noWrap
            sx={{ maxWidth: "55%", fontStyle: "italic" }}
          >
            “{row.comment}”
          </Typography>
        ) : null}
      </Box>

      <Collapse in={showComment}>
        <Box sx={{ pt: 1 }}>
          <TextField
            label={`Observação sobre ${row.member.name}`}
            placeholder="Ex.: avisou com antecedência, chegou atrasado..."
            value={row.comment}
            disabled={disabled}
            multiline
            minRows={2}
            size="small"
            fullWidth
            onChange={(event) => onCommentChange(event.target.value)}
            inputProps={{ maxLength: ATTENDANCE_COMMENT_LIMIT }}
            helperText={`${row.comment.length}/${ATTENDANCE_COMMENT_LIMIT} · Opcional`}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: 2,
                bgcolor: attendanceColors.subtleSurface,
              },
            }}
          />
        </Box>
      </Collapse>
    </Box>
  );
}
