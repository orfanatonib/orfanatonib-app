import { useQuery } from "@tanstack/react-query";
import { memberTeamLabel } from "./member-team.utils";
import { useCallback, useState } from "react";
import {
  apiGetUserProfile,
  apiCreateUser,
  apiDeleteUser,
  apiUpdateUser,
} from "./api";
import { CreateUserForm, UpadateUserForm } from "./types";
import { digitsOnly } from "@/utils/masks";
import { getApiErrorMessage } from "@/utils/apiErrorMessage";

export function useUserMutations(refreshPage: () => Promise<void> | void) {
  const [dialogLoading, setDialogLoading] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const createUser = useCallback(
    async (form: CreateUserForm) => {
      setDialogLoading(true);
      setDialogError("");

      try {
        const { confirmPassword: _confirm, ...payload } = form;
        await apiCreateUser({ ...payload, phone: digitsOnly(payload.phone) });
        await refreshPage();
      } catch (err: unknown) {
        setDialogError(getApiErrorMessage(err, "Erro ao criar usuário"));
        throw err;
      } finally {
        setDialogLoading(false);
      }
    },
    [refreshPage],
  );

  const updateUser = useCallback(
    async (
      id: string,
      form: Omit<UpadateUserForm, "password"> & {
        password?: string;
        confirmPassword?: string;
      },
    ) => {
      setDialogLoading(true);
      setDialogError("");

      try {
        const { confirmPassword: _confirm, ...payload } = form;
        await apiUpdateUser(id, {
          ...payload,
          phone: digitsOnly(payload.phone),
        });
        await refreshPage();
      } catch (err: unknown) {
        setDialogError(getApiErrorMessage(err, "Erro ao atualizar usuário"));
        throw err;
      } finally {
        setDialogLoading(false);
      }
    },
    [refreshPage],
  );

  const deleteUser = useCallback(
    async (id: string) => {
      setDialogLoading(true);
      setDialogError("");

      try {
        await apiDeleteUser(id);
        await refreshPage();
      } catch (err: unknown) {
        setDialogError(getApiErrorMessage(err, "Erro ao excluir usuário"));
        throw err;
      } finally {
        setDialogLoading(false);
      }
    },
    [refreshPage],
  );

  return {
    dialogLoading,
    dialogError,
    setDialogError,
    createUser,
    updateUser,
    deleteUser,
  };
}

export function useMemberTeamLabel(userId?: string) {
  const query = useQuery({
    queryKey: ["users", "member-team", userId],
    enabled: Boolean(userId),
    gcTime: 0,
    retry: false,
    refetchOnMount: "always",
    queryFn: async () => {
      if (!userId) throw new Error("Usuário não selecionado");
      const profile = await apiGetUserProfile(userId);
      return profile.memberProfile?.team ?? null;
    },
  });
  if (!userId) return "";
  return memberTeamLabel(
    query.isFetching ? undefined : query.data,
    query.isError,
  );
}
