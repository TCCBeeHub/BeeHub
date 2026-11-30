import { useEffect, useState } from "react";
import { ArrowLeft, Check, FileText, MessageCircle, Pencil, Send, Trash2, UsersRound, UserPlus, BookOpen, CalendarDays, UserCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { updateProfessorGroupTcc, transitionTcc, adicionarAlunoAoGrupo } from "../../services/portalApi";
import { STATUS_LABELS, orientationSummary } from "./portal-data";
import { ConversationPage } from "./ConversationPage";
import { EmptyState, PageHeading, SafeExternalLink } from "./PortalShared";

export function GroupWorkspacePage({
  group,
  data,
  user,
  onEditGroup,
  onDeleteGroup,
  onRefresh,
  onRemoveAluno,
}) {
  const isAluno = user?.rmAluno && !user?.rmProfessor;
  const isProfessor = user?.rmProfessor;

  const tcc = data.tccs.find(
    (item) => String(item.idGrupo) === String(group.idGrupo),
  );
  const students = data.alunos.filter(
    (item) => String(item.idGrupo) === String(group.idGrupo),
  );
  const orientation = data.orientacoes.find(
    (item) => String(item.idOrientacao) === String(group.idOrientacao),
  );
  const courseName = data.cursos.find(
    (item) => String(item.idCurso) === String(orientation?.idCurso),
  )?.nome || "—";
  
  const [editingTcc, setEditingTcc] = useState(false);
  const [tccDraft, setTccDraft] = useState({});
  const [tccBusy, setTccBusy] = useState(false);
  const [tccError, setTccError] = useState("");

  const [alunoSelecionado, setAlunoSelecionado] = useState("");
  const [busyAluno, setBusyAluno] = useState(false);

  useEffect(() => {
    setTccDraft({
      descricao: tcc?.descricao ?? "",
      feedbackOrientador: tcc?.feedbackOrientador ?? "",
      linkArtigo: tcc?.linkArtigo ?? "",
      linkSite: tcc?.linkSite ?? "",
      linkSlide: tcc?.linkSlide ?? "",
    });
  }, [tcc]);

  const alunosDisponiveis = data.alunos.filter((aluno) => {
    const jaEstaNoGrupo = String(aluno.idGrupo) === String(group.idGrupo);
    const mesmoCurso = String(aluno.idCurso) === String(orientation?.idCurso);
    const mesmaTurma = aluno.turma === orientation?.turma;
    const semGrupo = aluno.idGrupo == null || aluno.idGrupo === "";
    return !jaEstaNoGrupo && mesmoCurso && mesmaTurma && semGrupo;
  });

  const handleAddAluno = async () => {
    if (!alunoSelecionado) return;
    setBusyAluno(true);
    try {
      await adicionarAlunoAoGrupo(group.idGrupo, alunoSelecionado);
      setAlunoSelecionado("");
      await onRefresh();
    } catch (error) {
      alert(error.message || "Erro ao adicionar aluno.");
    } finally {
      setBusyAluno(false);
    }
  };

  const saveTcc = async (event) => {
    event.preventDefault();
    if (!tcc) return;
    setTccBusy(true);
    setTccError("");
    try {
      await updateProfessorGroupTcc(group.idGrupo, tccDraft);
      setEditingTcc(false);
      await onRefresh();
    } catch (error) {
      setTccError(error instanceof Error ? error.message : "Não foi possível salvar as orientações.");
    } finally {
      setTccBusy(false);
    }
  };

  const updateTccStatus = async (action) => {
    if (!tcc) return;
    setTccBusy(true);
    setTccError("");
    try {
      await transitionTcc(tcc.codTCC, action);
      await onRefresh();
    } catch (error) {
      setTccError(error instanceof Error ? error.message : "Não foi possível atualizar o status do TCC.");
    } finally {
      setTccBusy(false);
    }
  };

  return (
    <>
      <PageHeading
        eyebrow={isAluno ? "MEU GRUPO" : "ACOMPANHAMENTO DO GRUPO"}
        title={group.nomeGrupo}
        description={isAluno ? "Acompanhe os detalhes do seu grupo, integrantes e TCC." : "Informações, participantes, TCC e conversas deste grupo."}
        action={
          <div className="group-workspace-actions">
            <Link className="button button-secondary" to={isAluno ? "/" : "/grupos"}>
              <ArrowLeft size={16} /> {isAluno ? "Voltar ao início" : "Meus grupos"}
            </Link>
            {isProfessor && (
              <>
                <button className="button button-secondary" onClick={onEditGroup}>
                  <Pencil size={15} /> Editar grupo
                </button>
                {onDeleteGroup && (
                  <button className="button button-danger" onClick={onDeleteGroup}>
                    <Trash2 size={15} /> Excluir
                  </button>
                )}
              </>
            )}
          </div>
        }
      />

      {/* CARD DE RESUMO */}
      <section className="group-workspace-card">
        <div className="group-workspace-heading">
          <span className="group-card-icon"><UsersRound size={20} /></span>
          <div>
            <span className="eyebrow">INFORMAÇÕES DO GRUPO</span>
            <h2>{group.nomeGrupo}</h2>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginTop: "16px" }}>
          <div style={{ padding: "12px", border: "1px solid var(--border)", borderRadius: "8px", backgroundColor: "rgba(255,255,255,0.02)" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-secondary)", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
              <UserCheck size={14} /> ORIENTADOR
            </span>
            <strong>{orientationSummary(group, data)}</strong>
          </div>
          <div style={{ padding: "12px", border: "1px solid var(--border)", borderRadius: "8px", backgroundColor: "rgba(255,255,255,0.02)" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-secondary)", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
              <BookOpen size={14} /> CURSO
            </span>
            <strong>{courseName}</strong>
          </div>
          <div style={{ padding: "12px", border: "1px solid var(--border)", borderRadius: "8px", backgroundColor: "rgba(255,255,255,0.02)" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-secondary)", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
              <CalendarDays size={14} /> ANO LETIVO
            </span>
            <strong>{group.ano}</strong>
          </div>
          <div style={{ padding: "12px", border: "1px solid var(--border)", borderRadius: "8px", backgroundColor: "rgba(255,255,255,0.02)" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-secondary)", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
              <UsersRound size={14} /> INTEGRANTES
            </span>
            <strong>{students.length} de {group.capacidadeMaxima}</strong>
          </div>
        </div>
      </section>

      {/* PARTICIPANTES */}
      <section className="group-workspace-card">
        <div className="group-workspace-section-heading">
          <div>
            <span className="eyebrow">PARTICIPANTES</span>
            <h2>Alunos do grupo</h2>
          </div>
          <span className="soft-pill">{students.length} de {group.capacidadeMaxima} integrante(s)</span>
        </div>
        
        {students.length ? (
          <ul className="group-member-list">
            {students.map((student) => (
              <li key={student.rmAluno} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  {student.linkFoto
                    ? <img src={student.linkFoto} alt="" style={{ width: "32px", height: "32px", borderRadius: "50%", objectFit: "cover" }} />
                    : <span className="group-member-avatar"><UsersRound size={16} /></span>}
                  <span><strong>{student.nome || `RM ${student.rmAluno}`}</strong><small>RM {student.rmAluno}</small></span>
                </div>
                {isProfessor && onRemoveAluno && (
                  <button 
                    className="button button-danger" 
                    style={{ padding: "4px 8px", height: "auto" }}
                    onClick={() => onRemoveAluno(student)}
                    disabled={busyAluno}
                    title="Remover aluno"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="group-workspace-empty">Ainda não há alunos vinculados a este grupo.</p>
        )}

        {/* ÁREA PARA ADICIONAR NOVOS ALUNOS (APENAS PROFESSOR) */}
        {isProfessor && alunosDisponiveis.length > 0 && students.length < (group.capacidadeMaxima || 4) && (
          <div style={{ marginTop: "16px", padding: "16px", border: "1px solid var(--border)", borderRadius: "8px", backgroundColor: "rgba(255,255,255,0.02)" }}>
            <strong style={{ display: "block", marginBottom: "8px" }}>Adicionar novo aluno</strong>
            <div style={{ display: "flex", gap: "8px" }}>
              <select 
                value={alunoSelecionado} 
                onChange={(e) => setAlunoSelecionado(e.target.value)}
                style={{ flex: 1, padding: "8px", borderRadius: "4px", border: "1px solid var(--border)", backgroundColor: "var(--bg)", color: "var(--text)" }}
              >
                <option value="">Selecione um aluno disponível...</option>
                {alunosDisponiveis.map((a) => (
                  <option key={a.rmAluno} value={a.rmAluno}>
                    {a.nome || `RM ${a.rmAluno}`} (RM {a.rmAluno})
                  </option>
                ))}
              </select>
              <button 
                className="button button-primary" 
                onClick={handleAddAluno}
                disabled={!alunoSelecionado || busyAluno}
              >
                <UserPlus size={16} /> Adicionar
              </button>
            </div>
          </div>
        )}
      </section>

      {/* TCC */}
      <section className="group-workspace-card">
        <div className="group-workspace-section-heading">
          <div>
            <span className="eyebrow">TRABALHO DE CONCLUSÃO</span>
            <h2>Acompanhamento do TCC</h2>
          </div>
          {tcc && (
            <span className={`status-pill status-${String(tcc.status).toLowerCase()}`}>
              {STATUS_LABELS[tcc.status] || tcc.status}
            </span>
          )}
        </div>
        {tcc ? (
          <>
            <div className="group-tcc-detail">
              <span className="group-tcc-icon"><FileText size={19} /></span>
              <div><small>{tcc.codTCC}</small><h3>{tcc.tema}</h3></div>
            </div>
            {!editingTcc ? (
              <>
                <p className="group-tcc-description">{tcc.descricao || "O grupo ainda não adicionou uma descrição."}</p>
                {tcc.feedbackOrientador && (
                  <div className="group-tcc-feedback">
                    <strong>Orientação do professor</strong>
                    <p>{tcc.feedbackOrientador}</p>
                  </div>
                )}
                <div className="group-tcc-links">
                  {[
                    ["linkArtigo", "Artigo"],
                    ["linkSlide", "Apresentação"],
                    ["linkSite", "Site"],
                  ].map(([field, label]) => tcc[field] && (
                    <span key={field}>{label}: <SafeExternalLink href={tcc[field]} /></span>
                  ))}
                  {!tcc.linkArtigo && !tcc.linkSlide && !tcc.linkSite && (
                    <span className="group-workspace-empty">Nenhum arquivo ou link enviado ainda.</span>
                  )}
                </div>
                {isProfessor && (
                  <div className="group-tcc-actions">
                    <button
                      className="button button-secondary"
                      onClick={() => setEditingTcc(true)}
                      disabled={tccBusy}
                    >
                      <Pencil size={15} /> Orientar conteúdo e arquivos
                    </button>
                    {tcc.status === "ENTREGUE" && (
                      <>
                        <button className="button button-primary" onClick={() => updateTccStatus("aprovar")} disabled={tccBusy}>
                          Aprovar
                        </button>
                        <button className="button button-danger" onClick={() => updateTccStatus("reprovar")} disabled={tccBusy}>
                          Solicitar correção
                        </button>
                      </>
                    )}
                    {tcc.status === "APROVADO" && (
                      <button className="button button-primary" onClick={() => updateTccStatus("publicar")} disabled={tccBusy}>
                        Publicar TCC
                      </button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <form className="group-tcc-form" onSubmit={saveTcc}>
                <label className="form-field">
                  <span>Orientação ou correção para o grupo</span>
                  <textarea
                    value={tccDraft.feedbackOrientador}
                    rows={5}
                    maxLength={5000}
                    onChange={(event) => setTccDraft({ ...tccDraft, feedbackOrientador: event.target.value })}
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
                      value={tccDraft[field]}
                      onChange={(event) => setTccDraft({ ...tccDraft, [field]: event.target.value })}
                    />
                  </label>
                ))}
                {tccError && <p className="form-error" role="alert">{tccError}</p>}
                <div className="group-tcc-actions">
                  <button className="button button-secondary" type="button" onClick={() => setEditingTcc(false)} disabled={tccBusy}>
                    Cancelar
                  </button>
                  <button className="button button-primary" type="submit" disabled={tccBusy}>
                    <Check size={15} /> Salvar orientações
                  </button>
                </div>
              </form>
            )}
            {tccError && !editingTcc && <p className="form-error" role="alert">{tccError}</p>}
          </>
        ) : (
          <EmptyState
            title="Nenhum TCC cadastrado ainda"
            text={isAluno ? "Vá até a aba 'Meu TCC' para cadastrar o tema do seu trabalho." : "Quando o grupo cadastrar o trabalho, o acompanhamento aparecerá aqui."}
          />
        )}
      </section>

      {/* CHAT */}
      <section className="group-workspace-card">
        <div className="group-workspace-section-heading">
          <div>
            <span className="eyebrow">COMUNICAÇÃO</span>
            <h2><MessageCircle size={18} /> Conversas do grupo</h2>
          </div>
          <span className="local-message-tag"><Send size={12} /> PRIVADA</span>
        </div>
        <ConversationPage
          role={isAluno ? "aluno" : "professor"}
          user={user}
          data={data}
          groupId={group.idGrupo}
        />
      </section>
    </>
  );
}