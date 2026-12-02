import { afterEach, describe, expect, it, vi } from "vitest";
import { createEntity, deleteEntity, getPortalData, updateStudentTcc } from "./portalApi";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("portal data loading", () => {
  it("propagates backend connection failures instead of returning an empty dataset", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network unavailable")));

    await expect(
      getPortalData({
        role: "professor",
        user: { rmProfessor: "12345" },
      }),
    ).rejects.toThrow(
      "Não foi possível conectar ao servidor. Verifique se a API Java está disponível.",
    );
  });
});

describe("TCC updates", () => {
  it("updates a student TCC through its group route", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(null, { status: 204 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await updateStudentTcc(42, {
      tema: "BeeHub",
      descricao: "",
      linkArtigo: "",
      linkSite: "",
      linkSlide: "",
    });

    expect(fetchMock.mock.calls[0][0]).toMatch(/\/tcc\/grupo\/42$/);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      descricao: "",
      linkArtigo: "",
      linkSite: "",
      linkSlide: "",
    });
  });

  describe("orientation deletion", () => {
    it("uses the backend route keyed by professor and course", async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(null, { status: 204 }),
      );
      vi.stubGlobal("fetch", fetchMock);

      await deleteEntity("orientacoes", 7, {
        idOrientacao: 7,
        rmProfessor: 12345,
        idCurso: 9,
      });

      expect(fetchMock.mock.calls[0][0]).toMatch(
        /\/orientacao\/professor\/12345\/curso\/9$/,
      );
      expect(fetchMock.mock.calls[0][1].method).toBe("DELETE");
    });
  });

  describe("orientation creation", () => {
    it("does not send the auto-generated orientation key", async () => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(null, { status: 201 }),
      );
      vi.stubGlobal("fetch", fetchMock);

      await createEntity("orientacoes", {
        idOrientacao: 99,
        idCurso: 9,
        rmProfessor: 12345,
        turma: "A",
      });

      expect(fetchMock.mock.calls[0][0]).toMatch(/\/orientacao$/);
      expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
        idCurso: 9,
        rmProfessor: 12345,
        turma: "A",
      });
    });
  });
});
