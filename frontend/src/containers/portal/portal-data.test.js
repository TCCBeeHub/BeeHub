import { describe, expect, it } from "vitest";
import { buildDeleteError } from "./portal-data";

describe("delete dependency checks", () => {
  it("requires groups to be deleted before their orientation", () => {
    const error = buildDeleteError(
      "orientacoes",
      { idOrientacao: 5 },
      {
        grupos: [{ idGrupo: 11, idOrientacao: 5 }],
        cursos: [],
        alunos: [],
        tccs: [],
      },
    );

    expect(error).toBe("Exclua os grupos vinculados antes de excluir esta orientação.");
  });

  it("allows orientation deletion after all its groups are removed", () => {
    const error = buildDeleteError(
      "orientacoes",
      { idOrientacao: 5 },
      {
        grupos: [],
        cursos: [],
        alunos: [],
        tccs: [],
      },
    );

    expect(error).toBe("");
  });

  it("allows group deletion with students and a TCC to be validated by the backend", () => {
    const error = buildDeleteError(
      "grupos",
      { idGrupo: 11 },
      {
        grupos: [{ idGrupo: 11 }],
        cursos: [],
        alunos: [{ rmAluno: 123, idGrupo: 11 }],
        tccs: [{ idGrupo: 11, status: "ENTREGUE" }],
      },
    );

    expect(error).toBe("");
  });
});
