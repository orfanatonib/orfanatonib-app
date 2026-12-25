import { expect, it } from "vitest";
import { memberTeamLabel } from "./member-team.utils";

it("distingue carregamento, ausência confirmada e falha mesmo com dados antigos", () => {
  const team = {
    id: "1",
    numberTeam: 2,
    shelter: { id: "2", name: "Abrigo A" },
  };
  expect(memberTeamLabel(undefined, false)).toBe("Consultando equipe…");
  expect(memberTeamLabel(null, false)).toBe(
    "Nenhuma (ainda não vinculado a uma equipe).",
  );
  expect(memberTeamLabel(team, false)).toBe("Equipe 2 - Abrigo A");
  expect(memberTeamLabel(team, true)).toBe(
    "Não foi possível consultar a equipe.",
  );
});
