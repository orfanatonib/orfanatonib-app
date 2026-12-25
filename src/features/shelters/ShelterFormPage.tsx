import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Alert,
  Button,
  CircularProgress,
  Container,
  Snackbar,
  Typography,
} from "@mui/material";
import { motion } from "framer-motion";

import BackHeader from "@/components/common/header/BackHeader";
import {
  CreateShelterForm,
  EditShelterForm,
  EditableShelterTeam,
  TeamInputDto,
} from "./types";
import { useShelterMutations } from "./hooks";
import { apiFetchShelter } from "./api";

import "./ShelterFormPage.css";
import ShelterFormLeftPanel from "./ShelterFormLeftPanel";
import ShelterFormRightPanel from "./ShelterFormRightPanel";
import { TeamManagementRef } from "./components/TeamManagementSection";
import { getApiErrorMessage } from "@/utils/apiErrorMessage";

type SnackbarState = { open: boolean; message: string };

export default function ShelterFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;

  const [formData, setFormData] = useState<
    CreateShelterForm | EditShelterForm | null
  >(null);
  const [initialLoading, setInitialLoading] = useState<boolean>(isEdit);
  const [error, setError] = useState<string>("");

  const [savedShelterId, setSavedShelterId] = useState<string | null>(
    id || null,
  );

  const [file, setFile] = useState<File | null>(null);

  const [successSnackbar, setSuccessSnackbar] = useState<SnackbarState>({
    open: false,
    message: "",
  });

  const teamManagementRef = useRef<TeamManagementRef | null>(null);

  const {
    dialogLoading,
    dialogError,
    setDialogError,
    createShelter,
    updateShelter,
  } = useShelterMutations(async () => {
    const message = isEdit
      ? "Abrigo atualizado com sucesso!"
      : "Abrigo criado com sucesso!";
    setSuccessSnackbar({ open: true, message });

    await new Promise((resolve) => setTimeout(resolve, 2000));
    navigate("/adm/abrigos");
  });

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        setInitialLoading(true);

        if (isEdit && id) {
          const shelter = await apiFetchShelter(id);
          if (!isMounted) return;

          setSavedShelterId(shelter.id);

          setFormData({
            id: shelter.id,
            name: shelter.name,
            description: shelter.description || "",
            teamsQuantity: shelter.teamsQuantity || 1,
            address: shelter.address,

            mediaItem: shelter.mediaItem
              ? {
                  title: shelter.mediaItem.title,
                  description: shelter.mediaItem.description,
                  url: shelter.mediaItem.url,
                  isLocalFile: shelter.mediaItem.isLocalFile,
                  uploadType: shelter.mediaItem.uploadType,
                }
              : undefined,
            file: undefined,
          } as EditShelterForm);

          setFile(null);
        } else {
          setFormData({
            name: "",
            description: "",
            teamsQuantity: 1,
            address: {
              street: "",
              district: "",
              city: "",
              state: "",
              postalCode: "",
            },
            mediaItem: undefined,
            file: undefined,
          });

          setSavedShelterId(null);
          setFile(null);
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        setError(getApiErrorMessage(err, "Erro ao carregar abrigo"));
      } finally {
        if (isMounted) setInitialLoading(false);
      }
    };

    load();

    return () => {
      isMounted = false;
    };
  }, [id, isEdit]);

  const name = useMemo(() => formData?.name ?? "", [formData]);
  const description = useMemo(() => formData?.description ?? "", [formData]);
  const teamsQuantity = useMemo(() => formData?.teamsQuantity ?? 1, [formData]);

  const existingImageUrl = useMemo(() => formData?.mediaItem?.url, [formData]);

  const clearErrors = () => {
    setError("");
    setDialogError("");
  };

  const handleCancel = () => navigate("/adm/abrigos");

  const handleFileChange = (newFile: File | null) => {
    if (!formData) return;

    setFile(newFile);

    setFormData({
      ...formData,

      mediaItem: newFile
        ? {
            title: "Foto do Abrigo",
            description: "Imagem do abrigo",
            uploadType: "upload",
            url: "",
          }
        : formData.mediaItem,
      file: newFile || undefined,
    });
  };

  const handleRemoveExistingImage = () => {
    setFile(null);

    if (!formData) return;

    setFormData({
      ...formData,
      mediaItem: undefined,
      file: undefined,
    });
  };

  const convertTeamsToInputDto = (
    teams: EditableShelterTeam[],
  ): TeamInputDto[] => {
    return teams.map((team) => ({
      numberTeam: team.numberTeam,
      description: team.description || undefined,
      leaderProfileIds: (team.leaders || [])
        .map((l) => l.id)
        .filter((x: string) => !!x),
      memberProfileIds: (team.members || [])
        .map((t) => t.id)
        .filter((x: string) => !!x),
    }));
  };

  const validate = (): boolean => {
    if (!formData) return false;

    if (!formData.teamsQuantity || formData.teamsQuantity < 1) {
      setError("A quantidade de equipes é obrigatória e deve ser maior que 0");
      return false;
    }

    if (!formData.name?.trim()) {
      setError("O nome do abrigo é obrigatório");
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!formData) return;

    clearErrors();
    if (!validate()) return;

    try {
      const rest = formData;

      const teamsData = teamManagementRef.current?.getCurrentTeams() || [];
      const teamsInput = convertTeamsToInputDto(teamsData);

      if (isEdit && id) {
        const payload: Omit<EditShelterForm, "id"> = {
          name: rest.name,
          description: rest.description,
          teamsQuantity: rest.teamsQuantity,
          address: rest.address,
          teams: teamsInput,
        };

        if (file) {
          const formDataObj = new FormData();
          const shelterData = {
            ...payload,
            mediaItem: {
              uploadType: "upload",
              isLocalFile: true,
              fieldKey: "image",
              title: rest.mediaItem?.title || "Foto do Abrigo",
              description: rest.mediaItem?.description || "Imagem do abrigo",
            },
          };

          formDataObj.append("shelterData", JSON.stringify(shelterData));
          formDataObj.append("image", file);

          await updateShelter(id, formDataObj);
        } else {
          await updateShelter(id, payload);
        }
      } else {
        if (!rest.address || !rest.name || !rest.teamsQuantity)
          throw new Error("Preencha os dados do abrigo.");
        const payload: CreateShelterForm = {
          name: rest.name,
          description: rest.description,
          teamsQuantity: rest.teamsQuantity,
          address: rest.address,
        };

        if (teamsInput.length > 0) payload.teams = teamsInput;

        if (file) {
          const formDataObj = new FormData();
          const shelterData = {
            ...payload,
            mediaItem: {
              uploadType: "upload",
              isLocalFile: true,
              fieldKey: "image",
              title: rest.mediaItem?.title || "Foto do Abrigo",
              description: rest.mediaItem?.description || "Imagem do abrigo",
            },
          };

          formDataObj.append("shelterData", JSON.stringify(shelterData));
          formDataObj.append("image", file);

          await createShelter(formDataObj);
        } else {
          await createShelter(payload);
        }
      }
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, dialogError) || "Erro ao salvar abrigo");
    }
  };

  if (initialLoading) {
    return (
      <Container maxWidth="md" className="shelterFormPage__loading">
        <div className="shelterFormPage__loadingInner">
          <CircularProgress size={48} />
          <Typography
            variant="body2"
            color="text.secondary"
            className="shelterFormPage__loadingText"
          >
            Carregando abrigo...
          </Typography>
        </div>
      </Container>
    );
  }

  if (!formData) return null;

  return (
    <div className="shelterFormPage">
      <Container maxWidth={false} className="shelterFormPage__container">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <BackHeader title={isEdit ? "Editar Abrigo" : "Criar Abrigo"} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          <div className="shelterFormPage__grid">
            <ShelterFormLeftPanel
              isEdit={isEdit}
              name={name}
              description={description}
              address={formData.address ?? {}}
              existingImageUrl={existingImageUrl}
              file={file}
              dialogLoading={dialogLoading}
              error={error || dialogError}
              onCloseError={clearErrors}
              onChangeName={(v) => setFormData({ ...formData, name: v })}
              onChangeDescription={(v) =>
                setFormData({ ...formData, description: v })
              }
              onChangeAddress={(addr) =>
                setFormData({
                  ...formData,
                  address: {
                    street: "",
                    district: "",
                    city: "",
                    state: "",
                    postalCode: "",
                    ...formData.address,
                    ...addr,
                  },
                })
              }
              onChangeFile={handleFileChange}
              onRemoveExistingImage={handleRemoveExistingImage}
              onCancel={handleCancel}
              onSubmit={handleSubmit}
              showActions={false}
            />

            <ShelterFormRightPanel
              savedShelterId={savedShelterId}
              teamsQuantity={teamsQuantity}
              onChangeTeamsQuantity={(q) =>
                setFormData({ ...formData, teamsQuantity: q })
              }
              teamManagementRef={teamManagementRef}
            />
          </div>
        </motion.div>
      </Container>

      <div className="shelterFormPage__bottomActions">
        <Container maxWidth={false} className="shelterFormPage__container">
          <div className="shelterFormPage__bottomInner">
            <Button
              variant="outlined"
              onClick={handleCancel}
              disabled={dialogLoading}
              className="shelterFormBtn"
            >
              Cancelar
            </Button>

            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={dialogLoading}
              className="shelterFormBtn"
            >
              {isEdit ? "Salvar" : "Criar"}
            </Button>
          </div>
        </Container>
      </div>

      <Snackbar
        open={successSnackbar.open}
        autoHideDuration={5000}
        onClose={() => setSuccessSnackbar({ open: false, message: "" })}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setSuccessSnackbar({ open: false, message: "" })}
          className="shelterFormPage__snackbar"
        >
          {successSnackbar.message}
        </Alert>
      </Snackbar>
    </div>
  );
}
