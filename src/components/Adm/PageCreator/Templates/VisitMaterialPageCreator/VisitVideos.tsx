import {
  Box,
  TextField,
  Button,
  Grid,
  Select,
  MenuItem,
  InputLabel,
  FormControl,
  Typography,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import { Delete, Edit } from "@mui/icons-material";
import { Fragment, useState } from "react";
import { validateMediaURL } from "utils/validateMediaURL";
import {
  MediaItem,
  MediaType,
  MediaUploadType,
  MediaPlatform,
} from "store/slices/types";

interface Props {
  videos: MediaItem[];
  setVideos: (videos: MediaItem[]) => void;
}

export default function VisitVideos({ videos, setVideos }: Props) {
  const [newVideo, setNewVideo] = useState<MediaItem>({
    title: "",
    description: "",
    mediaType: MediaType.VIDEO,
    uploadType: MediaUploadType.LINK,
    url: "",
    platformType: MediaPlatform.YOUTUBE,
  });

  const [fileName, setFileName] = useState<string>("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [deleteIndex, setDeleteIndex] = useState<number | null>(null);

  const [errors, setErrors] = useState({
    title: false,
    description: false,
    url: false,
  });
  const [touched, setTouched] = useState({
    title: false,
    description: false,
    url: false,
  });

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const url = URL.createObjectURL(file);
    setNewVideo((prev) => ({ ...prev, url, file }));
  };

  const handleAddOrUpdate = () => {
    setTouched({ title: true, description: true, url: true });

    const isValid =
      newVideo.uploadType === MediaUploadType.UPLOAD ||
      validateMediaURL(newVideo.url, newVideo.platformType);
    const hasError =
      !newVideo.title ||
      !newVideo.description ||
      !newVideo.url ||
      (newVideo.uploadType === MediaUploadType.LINK && !isValid);

    setErrors({
      title: !newVideo.title,
      description: !newVideo.description,
      url:
        !newVideo.url ||
        (newVideo.uploadType === MediaUploadType.LINK && !isValid),
    });

    if (hasError) return;

    const updatedList = [...videos];
    if (editingIndex !== null) {
      updatedList[editingIndex] = newVideo;
      setEditingIndex(null);
    } else {
      updatedList.push(newVideo);
    }

    setVideos(updatedList);
    setNewVideo({
      title: "",
      description: "",
      mediaType: MediaType.VIDEO,
      uploadType: MediaUploadType.LINK,
      url: "",
      platformType: MediaPlatform.YOUTUBE,
    });
    setFileName("");
    setTouched({ title: false, description: false, url: false });
  };

  const handleEdit = (index: number) => {
    setNewVideo(videos[index]);
    setFileName(videos[index].file?.name || "");
    setEditingIndex(index);
  };

  const confirmRemove = () => {
    if (deleteIndex !== null) {
      setVideos(videos.filter((_, i) => i !== deleteIndex));
      setDeleteIndex(null);
    }
  };

  return (
    <Box
      data-testid="visit-material-video-editor"
      sx={{ width: { xs: "95%", md: "100%" }, mx: "auto" }}
    >
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6}>
          <TextField
            label="Título do Vídeo"
            fullWidth
            required
            value={newVideo.title}
            onChange={(e) => {
              setNewVideo((prev) => ({ ...prev, title: e.target.value }));
              if (touched.title)
                setTouched((prev) => ({ ...prev, title: false }));
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, title: true }))}
            error={touched.title && errors.title}
            helperText={
              touched.title && errors.title ? "Campo obrigatório" : ""
            }
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: 2,
                transition: "all 0.2s ease",
                "&:hover:not(.Mui-error)": {
                  "& .MuiOutlinedInput-notchedOutline": {
                    borderColor: "primary.main",
                  },
                },
                "&.Mui-focused": {
                  "& .MuiOutlinedInput-notchedOutline": {
                    borderWidth: 2,
                  },
                },
              },
              "& .MuiFormHelperText-root": {
                marginLeft: 0,
                marginTop: 1,
                fontSize: "0.75rem",
              },
            }}
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField
            label="Descrição do Vídeo"
            fullWidth
            required
            value={newVideo.description}
            onChange={(e) => {
              setNewVideo((prev) => ({ ...prev, description: e.target.value }));
              if (touched.description)
                setTouched((prev) => ({ ...prev, description: false }));
            }}
            onBlur={() =>
              setTouched((prev) => ({ ...prev, description: true }))
            }
            error={touched.description && errors.description}
            helperText={
              touched.description && errors.description
                ? "Campo obrigatório"
                : ""
            }
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: 2,
                transition: "all 0.2s ease",
                "&:hover:not(.Mui-error)": {
                  "& .MuiOutlinedInput-notchedOutline": {
                    borderColor: "primary.main",
                  },
                },
                "&.Mui-focused": {
                  "& .MuiOutlinedInput-notchedOutline": {
                    borderWidth: 2,
                  },
                },
              },
              "& .MuiFormHelperText-root": {
                marginLeft: 0,
                marginTop: 1,
                fontSize: "0.75rem",
              },
            }}
          />
        </Grid>

        <Grid item xs={12} sm={6}>
          <FormControl fullWidth>
            <InputLabel>Tipo</InputLabel>
            <Select
              label="Tipo"
              value={newVideo.uploadType}
              onChange={(e) => {
                const uploadType = e.target.value as MediaUploadType;
                setNewVideo({
                  ...newVideo,
                  uploadType,
                  platformType:
                    uploadType === MediaUploadType.LINK
                      ? MediaPlatform.YOUTUBE
                      : undefined,
                  url: "",
                  file: undefined,
                });
              }}
            >
              <MenuItem value={MediaUploadType.LINK}>Link</MenuItem>
              <MenuItem value={MediaUploadType.UPLOAD}>Upload</MenuItem>
            </Select>
          </FormControl>
        </Grid>

        {newVideo.uploadType === MediaUploadType.LINK && (
          <Fragment>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Plataforma</InputLabel>
                <Select
                  label="Plataforma"
                  value={newVideo.platformType || ""}
                  onChange={(e) =>
                    setNewVideo((prev) => ({
                      ...prev,
                      platformType: e.target.value as MediaPlatform,
                    }))
                  }
                >
                  <MenuItem value={MediaPlatform.YOUTUBE}>YouTube</MenuItem>
                  <MenuItem value={MediaPlatform.GOOGLE_DRIVE}>
                    Google Drive
                  </MenuItem>
                  <MenuItem value={MediaPlatform.ONEDRIVE}>OneDrive</MenuItem>
                  <MenuItem value={MediaPlatform.DROPBOX}>Dropbox</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="URL do Vídeo"
                fullWidth
                required
                value={newVideo.url}
                onChange={(e) => {
                  setNewVideo((prev) => ({ ...prev, url: e.target.value }));
                  if (touched.url)
                    setTouched((prev) => ({ ...prev, url: false }));
                }}
                onBlur={() => setTouched((prev) => ({ ...prev, url: true }))}
                error={touched.url && errors.url}
                helperText={
                  touched.url && errors.url ? "URL inválida ou obrigatória" : ""
                }
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 2,
                    transition: "all 0.2s ease",
                    "&:hover:not(.Mui-error)": {
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderColor: "primary.main",
                      },
                    },
                    "&.Mui-focused": {
                      "& .MuiOutlinedInput-notchedOutline": {
                        borderWidth: 2,
                      },
                    },
                  },
                  "& .MuiFormHelperText-root": {
                    marginLeft: 0,
                    marginTop: 1,
                    fontSize: "0.75rem",
                  },
                }}
              />
            </Grid>
          </Fragment>
        )}

        {newVideo.uploadType === MediaUploadType.UPLOAD && (
          <Grid item xs={12}>
            <Button variant="outlined" component="label">
              Upload de Vídeo
              <input
                type="file"
                hidden
                accept="video/*"
                onChange={handleUpload}
              />
            </Button>
            {fileName && (
              <Typography variant="body2" mt={1}>
                Arquivo selecionado: <strong>{fileName}</strong>
              </Typography>
            )}
          </Grid>
        )}

        <Grid item xs={12}>
          <Button
            data-testid="visit-material-video-add"
            variant="contained"
            fullWidth
            onClick={handleAddOrUpdate}
            sx={{
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 600,
              py: 1.5,
              "&:hover": {
                transform: "translateY(-2px)",
                boxShadow: 4,
              },
              transition: "all 0.2s ease",
            }}
          >
            {editingIndex !== null ? "Salvar Alterações" : "Adicionar Vídeo"}
          </Button>
        </Grid>
      </Grid>

      <Grid container spacing={3} mt={4}>
        {videos.map((video, index) => (
          <Grid item xs={12} sm={6} md={4} key={index}>
            <Box
              data-testid="visit-material-video-item"
              border={1}
              borderRadius={2}
              p={2}
              position="relative"
            >
              <Typography fontWeight="bold">{video.title}</Typography>
              <Typography variant="body2" mb={1}>
                {video.description}
              </Typography>
              {video.uploadType === MediaUploadType.LINK ? (
                <Box sx={{ aspectRatio: "16/9" }}>
                  <iframe
                    src={video.url}
                    title={video.title}
                    allowFullScreen
                    style={{ width: "100%", height: "100%", border: 0 }}
                  />
                </Box>
              ) : (
                <video controls style={{ width: "100%", marginTop: 8 }}>
                  <source src={video.url} />
                </video>
              )}
              <Box position="absolute" top={8} right={8} display="flex" gap={1}>
                <Tooltip title="Editar">
                  <IconButton
                    data-testid="visit-material-video-edit"
                    aria-label="Editar vídeo"
                    size="small"
                    onClick={() => handleEdit(index)}
                  >
                    <Edit fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Remover">
                  <IconButton
                    data-testid="visit-material-video-remove"
                    aria-label="Remover vídeo"
                    size="small"
                    color="error"
                    onClick={() => setDeleteIndex(index)}
                  >
                    <Delete fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
          </Grid>
        ))}
      </Grid>

      <Dialog
        data-testid="visit-material-video-remove-dialog"
        open={deleteIndex !== null}
        onClose={() => setDeleteIndex(null)}
      >
        <DialogTitle>Confirmar Exclusão</DialogTitle>
        <DialogContent>
          <Typography>Deseja realmente remover este vídeo?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteIndex(null)}>Cancelar</Button>
          <Button color="error" onClick={confirmRemove}>
            Remover
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
