import React from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  IconButton,
  Box,
  Divider,
  Chip,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import EmailIcon from "@mui/icons-material/Email";
import PhoneIcon from "@mui/icons-material/Phone";
import PersonIcon from "@mui/icons-material/Person";
import MarkEmailReadIcon from "@mui/icons-material/MarkEmailRead";
import DeleteIcon from "@mui/icons-material/Delete";
import { Contact } from "../types";

type Props = {
  contact: Contact | null;
  onClose: () => void;
  onMarkAsRead: () => void;
  onDelete: () => void;
};

export default function ContactDetailsModal({
  contact,
  onClose,
  onMarkAsRead,
  onDelete,
}: Props) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  if (!contact) return null;

  const handleMarkAsRead = () => {
    onMarkAsRead();
    onClose();
  };

  return (
    <Dialog
      data-testid="contact-view-dialog"
      open={!!contact}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3, width: isMobile ? "98%" : "auto" } }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          p: 2,
          pb: 0,
        }}
      >
        <DialogTitle
          sx={{
            p: 0,
            display: "flex",
            alignItems: "center",
            gap: 1,
            fontSize: { xs: ".9rem", md: "1.1rem" },
          }}
        >
          <MarkEmailReadIcon color="primary" /> Detalhes do Contato
        </DialogTitle>
        <IconButton
          data-testid="close-contact-view-dialog-button"
          aria-label="Fechar"
          onClick={onClose}
          sx={{ width: 44, height: 44 }}
        >
          <CloseIcon />
        </IconButton>
      </Box>

      <DialogContent sx={{ mt: 2, px: isMobile ? 2 : 3 }}>
        <Box display="flex" alignItems="center" mb={1}>
          <PersonIcon sx={{ mr: 1 }} />
          <Typography data-testid="contact-view-name">
            <strong>Nome:</strong> {contact.name}
          </Typography>
        </Box>
        <Box display="flex" alignItems="center" mb={1}>
          <EmailIcon sx={{ mr: 1 }} />
          <Typography data-testid="contact-view-email">
            <strong>Email:</strong> {contact.email}
          </Typography>
        </Box>
        <Box display="flex" alignItems="center" mb={1}>
          <PhoneIcon sx={{ mr: 1 }} />
          <Typography data-testid="contact-view-phone">
            <strong>Telefone:</strong> {contact.phone}
          </Typography>
        </Box>

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle2" gutterBottom>
          <strong>Mensagem:</strong>
        </Typography>
        <Typography
          data-testid="contact-view-message"
          variant="body2"
          sx={{ whiteSpace: "pre-wrap", mb: 2 }}
        >
          {contact.message}
        </Typography>

        <Chip
          data-testid="contact-view-status"
          label={contact.read ? "Lido" : "Não lido"}
          color={contact.read ? "success" : "warning"}
          size="small"
        />
      </DialogContent>

      <DialogActions
        sx={{ p: 2, flexDirection: isMobile ? "column" : "row", gap: 1 }}
      >
        <Button
          data-testid="contact-view-close"
          onClick={onClose}
          fullWidth={isMobile}
          sx={{ minHeight: 44 }}
        >
          Fechar
        </Button>

        {!contact.read ? (
          <Button
            data-testid="contact-view-mark-read"
            onClick={handleMarkAsRead}
            variant="contained"
            color="primary"
            fullWidth={isMobile}
            sx={{ minHeight: 44 }}
          >
            Marcar como lido
          </Button>
        ) : (
          <Button
            data-testid="contact-view-delete"
            onClick={onDelete}
            variant="contained"
            color="error"
            startIcon={<DeleteIcon />}
            fullWidth={isMobile}
            sx={{ minHeight: 44 }}
          >
            Excluir
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
