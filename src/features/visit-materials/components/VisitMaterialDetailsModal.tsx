import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  Button,
  IconButton,
  Divider,
  Paper,
  Grid,
} from "@mui/material";
import { ContentCopy, Close } from "@mui/icons-material";
import {
  buildVisitMaterialCategoryViews,
  formatDate,
} from "../../visit-materials/utils";
import DeleteConfirmDialog from "@/components/common/modal/DeleteConfirmDialog";
import { VisitMaterialPageResponseDto } from "../types";
import { VISIT_MATERIAL_TESTAMENT_LABELS } from "../constants";

interface VisitMaterialDetailsModalProps {
  material: VisitMaterialPageResponseDto | null;
  open: boolean;
  onClose: () => void;
  deletable?: boolean;
  onDelete?: () => Promise<void>;
}

export default function VisitMaterialDetailsModal({
  material,
  open,
  onClose,
  deletable = false,
  onDelete,
}: VisitMaterialDetailsModalProps) {
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleCopyUrl = (url: string) => navigator.clipboard.writeText(url);

  const handleConfirmDelete = async () => {
    if (!onDelete || isDeleting) return;
    try {
      setIsDeleting(true);
      await onDelete();
      setConfirmOpen(false);
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Dialog
        data-testid="visit-material-details-dialog"
        open={open}
        onClose={isDeleting ? undefined : onClose}
        fullWidth
        maxWidth="lg"
        PaperProps={{
          sx: {
            width: "100%",
            m: "10px auto",
            p: 2,
            borderRadius: 3,
            bgcolor: "#fafafa",
            position: "relative",
          },
        }}
      >
        <IconButton
          data-testid="visit-material-details-close"
          aria-label="Fechar detalhes do material"
          onClick={onClose}
          sx={{ position: "absolute", top: 8, right: 8, color: "#555" }}
          disabled={isDeleting}
        >
          <Close />
        </IconButton>

        <DialogTitle
          sx={{
            textAlign: "center",
            fontWeight: "bold",
            fontSize: "1.5rem",
            color: "#333",
            p: 2,
          }}
        >
          Detalhes dos Materiais de Visita
        </DialogTitle>

        <DialogContent sx={{ px: 2, py: 1 }}>
          {material && (
            <Stack spacing={4}>
              <Paper
                elevation={2}
                sx={{ p: 3, borderRadius: 2, bgcolor: "#fff" }}
              >
                <Typography
                  variant="h6"
                  fontWeight="bold"
                  color="primary"
                  textAlign="center"
                  mb={3}
                >
                  Informações Gerais
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <Typography variant="body1">
                      <strong>Título:</strong> {material.title || "Sem Título"}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Typography variant="body1">
                      <strong>Subtítulo:</strong>{" "}
                      {material.subtitle || "Sem Subtítulo"}
                    </Typography>
                  </Grid>
                  {material.testament && (
                    <Grid item xs={12} md={6}>
                      <Typography variant="body1">
                        <strong>Testamento:</strong>{" "}
                        {VISIT_MATERIAL_TESTAMENT_LABELS[material.testament]}
                      </Typography>
                    </Grid>
                  )}
                  <Grid item xs={12}>
                    <Typography variant="body1" sx={{ whiteSpace: "pre-wrap" }}>
                      <strong>Descrição:</strong>{" "}
                      {material.description || "Sem Descrição"}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Typography variant="body1">
                      <strong>Criado em:</strong>{" "}
                      {formatDate(material.createdAt)}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Typography variant="body1">
                      <strong>Atualizado em:</strong>{" "}
                      {formatDate(material.updatedAt)}
                    </Typography>
                  </Grid>
                </Grid>
              </Paper>

              <Divider sx={{ my: 2 }} />

              {buildVisitMaterialCategoryViews(material).map((category) => (
                <Paper
                  key={category.category}
                  data-testid={`visit-material-details-category-${category.category}`}
                  elevation={2}
                  sx={{ p: { xs: 2, sm: 3 }, borderRadius: 2, bgcolor: "#fff" }}
                >
                  <Typography
                    variant="h5"
                    fontWeight="bold"
                    color="primary"
                    mb={1}
                  >
                    {category.label}
                  </Typography>
                  {(category.title || category.description) && (
                    <Box sx={{ mb: 2 }}>
                      {category.title && (
                        <Typography fontWeight={700}>
                          {category.title}
                        </Typography>
                      )}
                      {category.description && (
                        <Typography
                          variant="body2"
                          sx={{ whiteSpace: "pre-wrap" }}
                        >
                          {category.description}
                        </Typography>
                      )}
                    </Box>
                  )}
                  <Stack spacing={2}>
                    {category.mediaSections.map((section) => (
                      <Box key={section.kind}>
                        <Typography
                          variant="subtitle1"
                          fontWeight="bold"
                          mb={1.5}
                        >
                          {section.icon} {section.label}
                        </Typography>
                        <Grid container spacing={2}>
                          {section.items.map((item) => (
                            <Grid item xs={12} md={6} key={item.id}>
                              <Box
                                sx={{
                                  p: 2,
                                  border: "1px solid #e0e0e0",
                                  borderRadius: 2,
                                  bgcolor: "#f9f9f9",
                                  height: "100%",
                                }}
                              >
                                <Typography variant="body1">
                                  <strong>Título:</strong>{" "}
                                  {item.title || "Sem Título"}
                                </Typography>
                                <Typography variant="body2" sx={{ mt: 0.5 }}>
                                  <strong>Descrição:</strong>{" "}
                                  {item.description || "Sem Descrição"}
                                </Typography>
                                <Box
                                  sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    mt: 1,
                                    gap: 1,
                                    flexWrap: "wrap",
                                  }}
                                >
                                  <Typography
                                    variant="body2"
                                    sx={{ wordBreak: "break-word" }}
                                  >
                                    <strong>URL:</strong> {item.url}
                                  </Typography>
                                  <IconButton
                                    data-testid="visit-material-details-copy-url"
                                    aria-label={`Copiar URL de ${item.title}`}
                                    size="small"
                                    onClick={() => handleCopyUrl(item.url)}
                                    title="Copiar URL"
                                    sx={{ color: "#1976d2" }}
                                  >
                                    <ContentCopy fontSize="small" />
                                  </IconButton>
                                </Box>
                              </Box>
                            </Grid>
                          ))}
                        </Grid>
                      </Box>
                    ))}
                  </Stack>
                </Paper>
              ))}
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ justifyContent: "center", p: 2, gap: 1 }}>
          {deletable && (
            <Button
              data-testid="visit-material-details-delete"
              variant="contained"
              color="error"
              onClick={() => setConfirmOpen(true)}
              disabled={!material || isDeleting}
              sx={{ minWidth: 128 }}
            >
              Excluir
            </Button>
          )}
          <Button
            data-testid="visit-material-details-dismiss"
            variant="outlined"
            onClick={onClose}
            disabled={isDeleting}
            sx={{ minWidth: 120 }}
          >
            Fechar
          </Button>
          <Button
            data-testid="visit-material-details-open-page"
            variant="contained"
            onClick={() => material && navigate(`/${material.route.path}`)}
            disabled={!material || isDeleting}
            sx={{ minWidth: 150 }}
          >
            Acessar Página
          </Button>
        </DialogActions>
      </Dialog>

      <DeleteConfirmDialog
        open={confirmOpen}
        title={material?.title}
        onClose={() => !isDeleting && setConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        loading={isDeleting}
        testId="visit-material-details-delete-dialog"
      />
    </>
  );
}
