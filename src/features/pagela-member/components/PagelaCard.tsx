import * as React from "react";
import {
  Card,
  CardContent,
  Chip,
  IconButton,
  Stack,
  Typography,
  Tooltip,
  Divider,
  Box,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { Delete, Edit, EventNote } from "@mui/icons-material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import type { Pagela } from "../types";
import { toLabelVisit } from "../utils";
import DeleteConfirmDialog from "@/components/common/modal/DeleteConfirmDialog";
import { MIN_TOUCH_TARGET_PX, PAGELA_TESTID_PREFIX as TID } from "../constants";

function formatPtBrDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

export default function PagelaCard({
  row,
  onEdit,
  onDelete,
}: {
  row: Pagela;
  onEdit: (r: Pagela) => void;
  onDelete: (r: Pagela) => Promise<void>;
}) {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down("sm"));

  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const chipMobileSx = {
    width: "100%",
    px: 0.5,
    height: 28,
    borderRadius: 2,
    "& .MuiChip-label": {
      px: 0.5,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
      fontWeight: 700,
      fontSize: "0.75rem",
    },
    "& .MuiChip-icon": { mr: 0.5 },
  } as const;

  const Chips = () =>
    isXs ? (
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "1fr",
          columnGap: 0.5,
          width: "100%",
        }}
      >
        <Tooltip title={row.present ? "Presente" : "Ausente"}>
          <Chip
            size="small"
            color={row.present ? "success" : "default"}
            icon={<CheckCircleIcon sx={{ fontSize: 16 }} />}
            label={row.present ? "Presente" : "Ausente"}
            data-testid={`${TID}-card-present-${row.id}`}
            sx={chipMobileSx}
          />
        </Tooltip>
      </Box>
    ) : (
      <Stack direction="row" spacing={0.75} flexWrap="wrap">
        <Chip
          size="small"
          color={row.present ? "success" : "default"}
          icon={<CheckCircleIcon sx={{ fontSize: 16 }} />}
          label={row.present ? "Presente" : "Ausente"}
          data-testid={`${TID}-card-present-${row.id}`}
          sx={{ fontWeight: 700 }}
        />
      </Stack>
    );

  const visitTitle = toLabelVisit(row.year, row.visit);

  return (
    <>
      <Card
        variant="outlined"
        data-testid={`${TID}-card-${row.id}`}
        sx={{
          borderRadius: 4,
          height: "100%",
          overflow: "hidden",
          transition: "transform .12s ease, box-shadow .12s ease",
          "&:hover": { transform: "translateY(-2px)", boxShadow: 4 },
        }}
      >
        <Box
          sx={{
            height: 6,
            background:
              "linear-gradient(90deg, #a0e3a2 0%, #b8d6ff 50%, #ffb8e6 100%)",
          }}
        />
        <CardContent sx={{ p: { xs: 1.5, md: 2 } }}>
          <Stack spacing={1.25}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
            >
              <Typography
                fontWeight={900}
                sx={{
                  display: "-webkit-box",
                  WebkitLineClamp: 1,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
                title={visitTitle}
                data-testid={`${TID}-card-title-${row.id}`}
              >
                {visitTitle}
              </Typography>

              <Stack direction="row" spacing={0.5}>
                <Tooltip title="Editar">
                  <IconButton
                    size="small"
                    onClick={() => onEdit(row)}
                    aria-label="Editar pagela"
                    data-testid={`${TID}-card-edit-${row.id}`}
                    sx={{
                      width: MIN_TOUCH_TARGET_PX,
                      height: MIN_TOUCH_TARGET_PX,
                    }}
                  >
                    <Edit fontSize="inherit" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Excluir">
                  <IconButton
                    size="small"
                    onClick={() => setConfirmOpen(true)}
                    aria-label="Excluir pagela"
                    data-testid={`${TID}-card-delete-${row.id}`}
                    sx={{
                      width: MIN_TOUCH_TARGET_PX,
                      height: MIN_TOUCH_TARGET_PX,
                    }}
                  >
                    <Delete fontSize="inherit" />
                  </IconButton>
                </Tooltip>
              </Stack>
            </Stack>

            <Stack
              direction="row"
              spacing={0.75}
              alignItems="center"
              sx={{ color: "text.secondary" }}
            >
              <EventNote fontSize="small" />
              <Typography
                variant="caption"
                data-testid={`${TID}-card-date-${row.id}`}
              >
                Registro: {formatPtBrDate(row.referenceDate)}
              </Typography>
            </Stack>

            <Divider />

            <Chips />

            {row.notes && (
              <Typography
                variant="body2"
                sx={{ mt: 0.5 }}
                data-testid={`${TID}-card-notes-${row.id}`}
              >
                {row.notes}
              </Typography>
            )}
          </Stack>
        </CardContent>
      </Card>

      <DeleteConfirmDialog
        open={confirmOpen}
        testId={`${TID}-delete-dialog-${row.id}`}
        title={visitTitle}
        onClose={() => (busy ? null : setConfirmOpen(false))}
        onConfirm={async () => {
          if (busy) return;
          try {
            setBusy(true);
            await onDelete(row);
            setConfirmOpen(false);
          } finally {
            setBusy(false);
          }
        }}
      />
    </>
  );
}
