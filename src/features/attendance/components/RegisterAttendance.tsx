import { invalidateAttendancePendings } from "@/features/attendance/pendingKeys";
import { useEffect, useMemo, useState, memo, useCallback } from "react";
import {
  Alert,
  Box,
  Card,
  CardContent,
  CardHeader,
  Divider,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  Button,
  Chip,
  CircularProgress,
} from "@mui/material";
import PersonPinCircleIcon from "@mui/icons-material/PersonPinCircle";
import MenuItem from "@mui/material/MenuItem";

import { registerAttendance } from "../api";
import { AttendanceType } from "../types";
import type {
  RegisterAttendanceDto,
  TeamScheduleDto,
  ValidationResult,
} from "../types";
import {
  occurrenceKey,
  validateScheduleDates,
  validateAttendanceComment,
  formatScheduleLabel,
  formatDateBR,
} from "../utils";
import { useFormSubmit } from "@/hooks/error-handling";

interface Props {
  schedules: TeamScheduleDto[];
  disabled?: boolean;
  onSuccess?: () => void;
}

const RegisterAttendance = ({ schedules, disabled, onSuccess }: Props) => {
  const [selectedKey, setSelectedKey] = useState<string>(
    schedules[0] ? occurrenceKey(schedules[0]) : "",
  );
  const [type, setType] = useState<AttendanceType>(AttendanceType.PRESENT);
  const [comment, setComment] = useState("");

  const submitAttendance = useCallback(async (data: RegisterAttendanceDto) => {
    await registerAttendance(data);
    void invalidateAttendancePendings();
  }, []);

  const { submit, isSubmitting, error, clearError } = useFormSubmit(
    submitAttendance,
    "register-attendance",
    {
      showSuccessNotification: true,
      successMessage: "Presença registrada com sucesso!",
    },
  );

  const selectedSchedule = useMemo(
    () => schedules.find((s) => occurrenceKey(s) === selectedKey),
    [schedules, selectedKey],
  );

  const scheduleKind = (s: TeamScheduleDto) => {
    const cat = s.category || (s.visitDate ? "visit" : "meeting");
    return cat === "visit" ? "Visita" : "Reunião";
  };

  const scheduleValidation = useMemo((): ValidationResult => {
    if (!selectedSchedule)
      return { isValid: false, errors: ["Selecione um evento"] };
    return validateScheduleDates(selectedSchedule);
  }, [selectedSchedule]);

  const commentValidation = useMemo((): ValidationResult => {
    return validateAttendanceComment(comment);
  }, [comment]);

  const isFormValid = useMemo(() => {
    return (
      scheduleValidation.isValid &&
      commentValidation.isValid &&
      !isSubmitting &&
      !disabled
    );
  }, [
    scheduleValidation.isValid,
    commentValidation.isValid,
    isSubmitting,
    disabled,
  ]);

  useEffect(() => {
    if (schedules.length > 0) setSelectedKey(occurrenceKey(schedules[0]));
    else setSelectedKey("");
  }, [schedules]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      if (!selectedSchedule) {
        // This would be handled by form validation, but let's be explicit
        return;
      }

      if (!scheduleValidation.isValid || !commentValidation.isValid) {
        return;
      }

      const dto: RegisterAttendanceDto = {
        scheduleId: selectedSchedule.id,
        category: selectedSchedule.category,
        type,
        comment: comment.trim() || undefined,
      };

      const success = await submit(dto);
      if (success) {
        setComment("");
        if (onSuccess) {
          onSuccess();
        }
      }
    },
    [
      selectedSchedule,
      scheduleValidation.isValid,
      commentValidation.isValid,
      type,
      comment,
      submit,
      onSuccess,
    ],
  );

  return (
    <Card variant="outlined" sx={{ borderRadius: 3 }}>
      <CardHeader
        avatar={
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              bgcolor: "primary.main",
              color: "primary.contrastText",
              display: "grid",
              placeItems: "center",
            }}
            aria-hidden="true"
          >
            <PersonPinCircleIcon />
          </Box>
        }
        title="Minha presença"
        subheader="Escolha o evento e marque Presente ou Falta."
      />

      <CardContent>
        <Stack spacing={2}>
          <form onSubmit={handleSubmit}>
            <Stack spacing={2}>
              {schedules.length !== 1 && (
                <TextField
                  select
                  label="Evento do time"
                  value={selectedKey}
                  onChange={(e) => setSelectedKey(e.target.value)}
                  required
                  size="small"
                  disabled={disabled || schedules.length === 0}
                  error={!scheduleValidation.isValid}
                  helperText={
                    schedules.length === 0
                      ? "Nenhum evento retornado para este time."
                      : !scheduleValidation.isValid
                        ? scheduleValidation.errors.join(", ")
                        : "Escolha o evento onde você participou ou faltou."
                  }
                  aria-describedby="schedule-helper-text"
                  inputProps={{
                    "aria-label": "Selecionar evento do time",
                  }}
                >
                  {schedules.map((s) => (
                    <MenuItem key={occurrenceKey(s)} value={occurrenceKey(s)}>
                      {formatScheduleLabel(s)}
                    </MenuItem>
                  ))}
                </TextField>
              )}

              {selectedSchedule && (
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: "grey.50",
                    border: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    gap={1}
                    flexWrap="wrap"
                  >
                    <Chip size="small" label={scheduleKind(selectedSchedule)} />
                    <Chip
                      size="small"
                      label={`#${selectedSchedule.visitNumber}`}
                    />
                    <Typography variant="body2" color="text.secondary">
                      {formatDateBR(
                        selectedSchedule.date ||
                          selectedSchedule.visitDate ||
                          selectedSchedule.meetingDate,
                      )}
                    </Typography>
                  </Stack>

                  {selectedSchedule.lessonContent && (
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      <b>Lição:</b> {selectedSchedule.lessonContent}
                    </Typography>
                  )}

                  {(selectedSchedule.meetingRoom ||
                    selectedSchedule.observation) && (
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mt: 0.5 }}
                    >
                      {selectedSchedule.meetingRoom
                        ? `Sala: ${selectedSchedule.meetingRoom}`
                        : ""}
                      {selectedSchedule.meetingRoom &&
                      selectedSchedule.observation
                        ? " • "
                        : ""}
                      {selectedSchedule.observation
                        ? `Obs.: ${selectedSchedule.observation}`
                        : ""}
                    </Typography>
                  )}
                </Box>
              )}

              <Stack direction="row" alignItems="center" spacing={1}>
                <Typography variant="body2" color="text.secondary">
                  Situação
                </Typography>
                <ToggleButtonGroup
                  value={type}
                  exclusive
                  onChange={(_, value) => value && setType(value)}
                  size="small"
                  color="primary"
                  aria-label="Selecionar tipo de presença"
                  role="radiogroup"
                >
                  <ToggleButton
                    value="present"
                    aria-label="Marcar como presente"
                  >
                    Presente
                  </ToggleButton>
                  <ToggleButton value="absent" aria-label="Marcar como falta">
                    Falta
                  </ToggleButton>
                </ToggleButtonGroup>
              </Stack>

              <TextField
                label="Comentário (opcional)"
                placeholder="Ex.: Cheguei 10 minutos antes / estava doente"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                size="small"
                multiline
                minRows={2}
                disabled={disabled}
                error={!commentValidation.isValid}
                helperText={
                  !commentValidation.isValid
                    ? commentValidation.errors.join(", ")
                    : `${comment.length}/500 caracteres`
                }
                inputProps={{
                  maxLength: 500,
                  "aria-label": "Comentário opcional sobre presença",
                  "aria-describedby": "comment-helper-text",
                }}
                aria-describedby="comment-helper-text"
              />

              <Divider />

              <Button
                type="submit"
                sx={{ minHeight: 44 }}
                variant="contained"
                disabled={!isFormValid || !selectedKey || isSubmitting}
                startIcon={
                  isSubmitting ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : null
                }
                aria-label={
                  isSubmitting
                    ? "Enviando registro de presença"
                    : "Registrar presença no evento selecionado"
                }
              >
                {isSubmitting ? "Enviando..." : "Registrar Presença"}
              </Button>
            </Stack>
          </form>

          {error && (
            <Alert severity="error" onClose={clearError}>
              {error.message}
            </Alert>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
};

RegisterAttendance.displayName = "RegisterAttendance";

export default memo(RegisterAttendance);
