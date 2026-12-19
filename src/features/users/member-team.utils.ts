import type { UserProfile } from "./api";

export function memberTeamLabel(
  team: NonNullable<UserProfile["memberProfile"]>["team"],
  unavailable: boolean,
): string {
  if (unavailable) return "Não foi possível consultar a equipe.";
  if (team === undefined) return "Consultando equipe…";
  if (team === null) return "Nenhuma (ainda não vinculado a uma equipe).";
  return `Equipe ${team.numberTeam} - ${team.shelter?.name ?? "—"}`;
}
