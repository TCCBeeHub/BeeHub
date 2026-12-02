import { useEffect, useState } from "react";
import { Check, Send } from "lucide-react";
import {
  createEntity,
  entregarTcc,
  getPublicationVoteStatus,
  updateStudentTcc,
  voteForTccPublication,
} from "../../services/portalApi";
import { STATUS_LABELS } from "./portal-data";
import { calculateTccProgress } from "./tcc-progress";
import { TccProgress } from "./TccProgress";
import { EmptyState, PageHeading } from "./PortalShared";

function draftFromTcc(tcc) {
  return {
    tema: tcc?.tema ?? "",
    descricao: tcc?.descricao ?? "",
    linkArtigo: tcc?.linkArtigo ?? "",
    linkSlide: tcc?.linkSlide ?? "",
    linkSite: tcc?.linkSite ?? "",
  };
}

export function StudentTccPage({ data, groupId, onRefresh }) {
  const tcc = data.tccs.find((item) => String(item.idGrupo) === String(groupId));
  const [draft, setDraft] = useState(() => draftFromTcc(tcc));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [voteStatus, setVoteStatus] = useState(null);
  const [voteLoading, setVoteLoading] = useState(false);
  const [voteBusy, setVoteBusy] = useState(false);
  const [voteError, setVoteError] = useState("");
  const tccId = tcc?.codTCC;
  const tccStatus = tcc?.status;

  useEffect(() => {
    setDraft(draftFromTcc(tcc));
  }, [tcc]);

  useEffect(() => {
    if (tccId == null || !["APROVADO", "PUBLICADO"].includes(tccStatus)) {
      setVoteStatus(null);
      setVoteError("");
      return undefined;
    }

    const controller = new AbortController();
    setVoteLoading(true);
    setVoteError("");
    getPublicationVoteStatus(tccId, controller.signal)
      .then(setVoteStatus)
      .catch((loadError) => {
        if (!controller.signal.aborted) {
          setVoteError(
            loadError instanceof Error
              ? loadError.message
              : "Não foi possível carregar a votação.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setVoteLoading(false);
      });

    return () => controller.abort();
  }, [tccId, tccStatus]);

  if (groupId == null || groupId === "") {
    return (
      <>
        <PageHeading
          eyebrow="MINHA ÁREA"
          title="Meu TCC"
          description="O TCC fica disponível quando você estiver vinculado a um grupo."
        />
        <EmptyState title="Nenhum grupo vinculado" text="Peça ao professor para incluir você em um grupo." />
      </>
    );
  }

  const progress = calculateTccProgress(draft);
  const editable = !tcc || ["EM_ANDAMENTO", "REPROVADO"].includes(tcc.status);
  const publicacaoEncerrada =
    voteStatus?.encerrada || tcc?.status === "PUBLICADO";

  const handleChange = (field, value) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setNotice("");
    setError("");
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (tcc) {
        await updateStudentTcc(groupId, draft);
        setNotice("Alterações salvas.");
      } else {
        await createEntity("tccs", { idGrupo: groupId, ...draft });
        setNotice("TCC cadastrado.");
      }
      await onRefresh();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Não foi possível salvar o TCC.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitForReview = async () => {
    if (!tcc) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await updateStudentTcc(groupId, draft);
      await entregarTcc(tcc.codTCC);
      setNotice("TCC enviado ao professor para avaliação.");
      await onRefresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Não foi possível enviar o TCC para avaliação.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleVote = async (desejaPublicar) => {
    if (!tcc) return;
    setVoteBusy(true);
    setVoteError("");
    try {
      const result = await voteForTccPublication(tcc.codTCC, desejaPublicar);
      setVoteStatus(result);
      if (result.status === "PUBLICADO") await onRefresh();
    } catch (voteError) {
      setVoteError(
        voteError instanceof Error
          ? voteError.message
          : "Não foi possível registrar seu voto.",
      );
    } finally {
      setVoteBusy(false);
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="MINHA ÁREA"
        title="Meu TCC"
        description="Edite os dados e links do trabalho. Você pode salvar um rascunho e enviá-lo para avaliação quando estiver completo."
      />
      <section className="student-tcc-panel">
        <div className="student-tcc-heading">
          <div>
            <span className="eyebrow">{tcc ? `TCC ${tcc.codTCC}` : "NOVO TRABALHO"}</span>
            <h2>{tcc?.tema || "Informações do TCC"}</h2>
          </div>
          {tcc && (
            <span className={`status-pill status-${String(tcc.status).toLowerCase()}`}>
              {STATUS_LABELS[tcc.status] || tcc.status}
            </span>
          )}
        </div>

        <TccProgress tcc={draft} />

        {tcc?.feedbackOrientador && (
          <div className="student-tcc-feedback">
            <strong>Retorno do professor</strong>
            <p>{tcc.feedbackOrientador}</p>
          </div>
        )}

        <form className="student-tcc-form" noValidate onSubmit={handleSave}>
          <label className="form-field">
            <span>Tema do TCC</span>
            <input
              type="text"
              value={draft.tema}
              disabled={!editable || busy}
              onChange={(event) => handleChange("tema", event.target.value)}
            />
          </label>
          <label className="form-field student-tcc-description">
            <span>Descrição</span>
            <textarea
              value={draft.descricao}
              rows={6}
              disabled={!editable || busy}
              onChange={(event) => handleChange("descricao", event.target.value)}
            />
          </label>
          {[
            ["linkArtigo", "Link do artigo"],
            ["linkSlide", "Link da apresentação"],
            ["linkSite", "Link do site"],
          ].map(([field, label]) => (
            <label className="form-field" key={field}>
              <span>{label}</span>
              <input
                type="url"
                placeholder="https://"
                value={draft[field]}
                disabled={!editable || busy}
                onChange={(event) => handleChange(field, event.target.value)}
              />
            </label>
          ))}
          {error && <p className="form-error" role="alert">{error}</p>}
          {notice && <p className="student-tcc-notice" role="status">{notice}</p>}
          {editable && (
            <div className="student-tcc-actions">
              <button className="button button-primary" type="submit" disabled={busy}>
                <Check size={16} /> {busy ? "Salvando..." : tcc ? "Salvar alterações" : "Cadastrar TCC"}
              </button>
              {tcc && (
                <button
                  className="button button-secondary"
                  type="button"
                  disabled={busy || progress.percentage !== 100}
                  onClick={handleSubmitForReview}
                >
                  <Send size={16} />
                  {busy ? "Enviando..." : tcc.status === "REPROVADO" ? "Reenviar para avaliação" : "Enviar para avaliação"}
                </button>
              )}
            </div>
          )}
        </form>

        {tcc?.status === "ENTREGUE" && (
          <p className="student-tcc-notice" role="status">
            Seu trabalho está com o professor para avaliação.
          </p>
        )}
        {tcc?.status === "APROVADO" && (
          <section className="student-tcc-vote">
            <h3>O grupo quer publicar o TCC na galeria?</h3>
            <p>Todos os integrantes precisam votar. A publicação ocorre se mais da metade votar sim.</p>
            {voteLoading ? (
              <p role="status">Carregando votação...</p>
            ) : voteStatus ? (
              <>
                <p>
                  Sim: {voteStatus.votosSim} · Não: {voteStatus.votosNao} ·
                  {" "}{voteStatus.votosRecebidos} de {voteStatus.totalAlunos} votos
                </p>
                {publicacaoEncerrada ? (
                  <p role="status">
                    {voteStatus.status === "PUBLICADO"
                      ? "O TCC foi publicado na galeria."
                      : "A votação terminou sem maioria favorável. O TCC continua aprovado, mas não será publicado."}
                  </p>
                ) : (
                  <>
                    {voteStatus.meuVoto !== null && (
                      <p>Seu voto atual: {voteStatus.meuVoto ? "Sim" : "Não"}</p>
                    )}
                    <div className="student-tcc-actions">
                      <button
                        className="button button-primary"
                        type="button"
                        aria-pressed={voteStatus.meuVoto === true}
                        disabled={voteBusy}
                        onClick={() => handleVote(true)}
                      >
                        Votar sim
                      </button>
                      <button
                        className="button button-secondary"
                        type="button"
                        aria-pressed={voteStatus.meuVoto === false}
                        disabled={voteBusy}
                        onClick={() => handleVote(false)}
                      >
                        Votar não
                      </button>
                    </div>
                  </>
                )}
              </>
            ) : (
              <p role="status">Não foi possível carregar o resultado da votação.</p>
            )}
            {voteError && <p className="form-error" role="alert">{voteError}</p>}
          </section>
        )}
        {tcc?.status === "PUBLICADO" && (
          <p className="student-tcc-notice" role="status">
            O TCC foi publicado na galeria.
          </p>
        )}
      </section>
    </>
  );
}
