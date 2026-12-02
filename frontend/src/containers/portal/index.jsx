import { useCallback, useEffect, useState } from "react";
import { LogOut, Search, X, Megaphone, AlertTriangle } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import logo from "/imagens/BeeHubHorizontal.jpeg";
import { 
  createEntity, 
  deleteEntity, 
  getPortalData, 
  updateEntity, 
  updateProfessorGroup, 
  updateProfessorGroupTcc,
  updateStudentTcc,
  adicionarAlunoAoGrupo,
  removerAlunoDoGrupo,
  enviarAvisoGeral
} from "../../services/portalApi";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { ACCOUNT_PASSWORD_FIELDS, buildDeleteError, COLLECTION_CONFIG, filterCollection, getCollectionForSection, getPageTitle, getPathRecordId, getSectionFromPath, getTccCourse, matchesId, NAV_ITEMS, ROLE_LABELS } from "./portal-data";
import { canDelete, canEdit, getBlankRecord, validateRecord } from "./portal-records";
import { Dashboard } from "./Dashboard";
import { ConversationPage } from "./ConversationPage";
import { EntityForm, DetailDialog } from "./EntityForms";
import { GroupWorkspacePage } from "./GroupWorkspacePage";
import { StudentTccPage } from "./StudentTccPage";
import { ResourcePage } from "./ResourcePage";
import { EmptyState, GroupCards, PageHeading, PublicCourseTccPage, ThemeToggle, UserProfilePage, StudentGroupCard } from "./PortalShared";
import "./portal.css";

export { LoginPage } from "./LoginPage";

export function PortalApp() {
  const { role, user, logout } = useAuth();
  const { theme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState(() =>
    Object.fromEntries(Object.keys(COLLECTION_CONFIG).map((key) => [key, []])),
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [flash, setFlash] = useState("");
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState(null);
  const [formError, setFormError] = useState("");

  // Estados para o Aviso Geral
  const [avisoGeralModal, setAvisoGeralModal] = useState(false);
  const [avisoGeralTexto, setAvisoGeralTexto] = useState("");
  const [avisoGeralBusy, setAvisoGeralBusy] = useState(false);

  // Estados para Exclusão de Aluno do Grupo
  const [alunoParaRemover, setAlunoParaRemover] = useState(null);
  const [removendoAluno, setRemovendoAluno] = useState(false);

  const refreshPortal = useCallback(async (signal) => {
    setLoading(true);
    setLoadError("");
    try {
      setData(await getPortalData({ role, user, signal }));
    } catch (error) {
      if (signal?.aborted) return;
      setLoadError(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os dados do servidor.",
      );
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [role, user]);

  useEffect(() => {
    const controller = new AbortController();
    refreshPortal(controller.signal);
    return () => controller.abort();
  }, [refreshPortal]);

  const section = getSectionFromPath(location.pathname);
  const ownStudent = role === "aluno"
    ? data.alunos.find((item) => matchesId(item.rmAluno, user?.rmAluno))
    : null;
  const studentGroupId = user?.idGrupo ?? ownStudent?.idGrupo;
  const hasStudentGroup =
    studentGroupId != null &&
    studentGroupId !== "" &&
    data.grupos.some((group) => matchesId(group.idGrupo, studentGroupId));
  const menu = role === "aluno" && !hasStudentGroup
    ? NAV_ITEMS.aluno.filter((item) => !["tccs", "conversas"].includes(item.id))
    : NAV_ITEMS[role] || [];
  const isDetails = section === "tcc-detail";
  const isGroupDetails = section === "grupos" &&
    location.pathname.split("/").filter(Boolean).length === 2;
  const collection = getCollectionForSection(section);
  const allowedSections = new Set(menu.map((item) => item.id));

  if (!menu.length) return <Navigate to="/entrar" replace />;

  if (section === "home" && !allowedSections.has("home")) {
    return <Navigate to="/" replace />;
  }
  if (section === "perfil" && role === "visitante") {
    return <Navigate to="/" replace />;
  }
  if (
    section === "conversas" &&
    (!["aluno", "professor"].includes(role) || !allowedSections.has("conversas"))
  ) {
    return <Navigate to="/" replace />;
  }
  if (
    role === "aluno" &&
    !hasStudentGroup &&
    ["conversas", "tccs"].includes(section)
  ) {
    return <Navigate to="/" replace />;
  }
  if (
    collection &&
    !allowedSections.has(collection) &&
    !(role === "aluno" && collection === "cursos")
  ) {
    return <Navigate to="/" replace />;
  }
  if (
    (isDetails || section === "curso-tccs") &&
    (role === "administrador" ||
      role === "professor" ||
      role === "aluno" ||
      role === "visitante")
  ) {
    const expected = section === "tcc-detail" ? "tccs" : "cursos";
    if (role !== "administrador" && !allowedSections.has(expected)) {
      return <Navigate to="/" replace />;
    }
  }

  const displayName =
    user?.displayName ||
    user?.userAdmin ||
    (role === "aluno"
      ? `RM ${user?.rmAluno || "—"}`
      : role === "professor"
        ? `RM ${user?.rmProfessor || "—"}`
        : role === "administrador"
          ? "Administrador"
          : "Visitante");
  const currentTitle = getPageTitle(section, role);

  const closeDialog = () => {
    setDialog(null);
    setFormError("");
  };

  const openEditor = (targetCollection, record) => {
    setFormError("");
    const draft = record || { ...getBlankRecord(targetCollection, data) };

    if (!record && ACCOUNT_PASSWORD_FIELDS[targetCollection]) {
      draft[ACCOUNT_PASSWORD_FIELDS[targetCollection]] = "";
    }

    if (!record && targetCollection === "tccs") {
      if (role === "aluno") {
        const tccExistente = data.tccs.find(t => String(t.idGrupo) === String(user?.idGrupo));
        if (tccExistente) {
          return openEditor("tccs", tccExistente);
        }
        draft.idGrupo = Number(user?.idGrupo) || "";
      }
      if (role === "professor") {
        const assignedGroups = filterCollection(role, user, data, "grupos").filter(
          (group) => !data.tccs.some((item) => item.idGrupo === group.idGrupo),
        );
        if (assignedGroups.length === 1) draft.idGrupo = assignedGroups[0].idGrupo;
      }
    }

    if (!record && targetCollection === "grupos" && role === "professor") {
      draft.quantidadeAlunos = 0;
      draft.alunosSelecionados = [];
      draft.idOrientacao = "";
    }

    setDialog({
      type: "form",
      collection: targetCollection,
      record: draft,
      editing: Boolean(record),
      editingKey: record?.[COLLECTION_CONFIG[targetCollection].key],
    });
  };

  const saveRecord = async (event) => {
    event.preventDefault();
    const { collection: targetCollection, record, editing, editingKey } = dialog;
    
    const message = validateRecord(targetCollection, record, data, editingKey, role, user);
    if (message) {
      setFormError(message);
      return;
    }
    
    try {
      if (editing) {
        if (role === "professor" && targetCollection === "grupos") {
          await updateProfessorGroup(editingKey, record);
        } else if (role === "professor" && targetCollection === "tccs") {
          await updateProfessorGroupTcc(record.idGrupo, record);
        } else if (role === "aluno" && targetCollection === "tccs") {
          await updateStudentTcc(record.idGrupo, record);
        } else {
          await updateEntity(targetCollection, editingKey, record);
        }
      } else {
        const payload = { ...record };
        if (targetCollection === "cursos") delete payload.idCurso;
        if (targetCollection === "orientacoes") delete payload.idOrientacao;

        if (targetCollection === "grupos") {
          delete payload.idGrupo;
          delete payload.linkFoto;

          if (role === "professor") {
            const alunosSelecionados = (payload.alunosSelecionados || [])
              .filter((rm) => rm !== "" && rm != null);
              
            delete payload.quantidadeAlunos;
            delete payload.alunosSelecionados;

            if (!payload.idOrientacao) {
              setFormError("Selecione uma orientação para o grupo.");
              return;
            }

            const grupoCriado = await createEntity(targetCollection, payload);
            
            if (alunosSelecionados.length > 0) {
              for (const rmAluno of alunosSelecionados) {
                await adicionarAlunoAoGrupo(grupoCriado.idGrupo, rmAluno);
              }
            }

            closeDialog();
            setFlash("Grupo criado e alunos vinculados com sucesso!");
            await refreshPortal();
            return;
          } else {
            delete payload.quantidadeAlunos;
            delete payload.alunosSelecionados;
          }
        }

        if (targetCollection === "alunos") {
          for (const field of ["email", "descricao", "linkFoto", "idGrupo"]) {
            delete payload[field];
          }
        }
        if (targetCollection === "professores") {
          for (const field of ["email", "descricao", "linkFoto"]) {
            delete payload[field];
          }
        }
        await createEntity(targetCollection, payload);
      }
      closeDialog();
      setFlash("Alterações salvas no servidor.");
      await refreshPortal();
    } catch (error) {
      let detalhe = error instanceof Error ? error.message : "Erro desconhecido";
      if (error?.response?.data?.message) {
        detalhe = error.response.data.message;
      }
      setFormError(`Ocorreu um erro: ${detalhe}`);
      console.error("Erro no saveRecord:", error);
    }
  };

  const handleAvisoGeral = async () => {
    if (!avisoGeralTexto.trim()) return;
    setAvisoGeralBusy(true);
    try {
      await enviarAvisoGeral(avisoGeralTexto.trim());
      setFlash("Aviso enviado para todos os grupos com sucesso!");
      setAvisoGeralModal(false);
      setAvisoGeralTexto("");
      await refreshPortal();
    } catch (e) {
      setFlash(`Erro ao enviar aviso: ${e.message}`);
    } finally {
      setAvisoGeralBusy(false);
    }
  };

  // Função para confirmar a remoção do aluno
  const confirmarRemocaoAluno = async () => {
    if (!alunoParaRemover) return;
    setRemovendoAluno(true);
    try {
      await removerAlunoDoGrupo(alunoParaRemover.idGrupo, alunoParaRemover.rmAluno);
      setFlash(`Aluno ${alunoParaRemover.nome} removido com sucesso!`);
      setAlunoParaRemover(null);
      await refreshPortal();
    } catch (error) {
      setFlash(`Erro ao remover aluno: ${error.message}`);
    } finally {
      setRemovendoAluno(false);
    }
  };

  const deleteRecord = async (targetCollection, record) => {
    const key = COLLECTION_CONFIG[targetCollection].key;
    const dependencyError = buildDeleteError(targetCollection, record, data);
    if (dependencyError) {
      setFlash(dependencyError);
      closeDialog();
      return;
    }
    const confirmation = targetCollection === "orientacoes"
      ? "Excluir esta orientação? Todos os grupos vinculados precisam ser excluídos antes."
      : targetCollection === "grupos"
        ? "Excluir este grupo? Os alunos serão desvinculados e um TCC ainda não aprovado ou publicado será apagado. TCC aprovado ou publicado impede a exclusão."
        : `Excluir este registro de ${COLLECTION_CONFIG[targetCollection].singular}?`;
    if (!window.confirm(confirmation)) {
      return;
    }
    try {
      await deleteEntity(targetCollection, record[key], record);
      closeDialog();
      setFlash("Registro excluído do servidor.");
      await refreshPortal();
    } catch (error) {
      setFlash(
        error instanceof Error
          ? error.message
          : "Não foi possível excluir o registro do servidor.",
      );
    }
  };

  const switchProfile = () => {
    logout();
    navigate("/entrar", { replace: true });
  };

  let page;
  if (section === "home") {
    page = <Dashboard role={role} user={user} data={data} />;
  } else if (section === "perfil") {
    const profileCollection = role === "aluno" ? "alunos" : "professores";
    const profileRows = filterCollection(role, user, data, profileCollection);
    page = (
      <UserProfilePage
        role={role}
        record={profileRows[0]}
        data={data}
        onEdit={() => profileRows[0] && openEditor(profileCollection, profileRows[0])}
      />
    );
  } else if (section === "conversas") {
    page = (
      <ConversationPage
        role={role}
        user={user}
        data={data}
      />
    );
  } else if (section === "curso-tccs") {
    const courseId = getPathRecordId(location.pathname);
    const course = data.cursos.find((item) => matchesId(item.idCurso, courseId));
    const publicTccs = filterCollection(role, user, data, "tccs").filter(
      (item) => course && getTccCourse(item, data)?.idCurso === course.idCurso,
    );
    page = course ? (
      <PublicCourseTccPage
        course={course}
        data={data}
        tccs={publicTccs}
        search={search}
      />
    ) : (
      <EmptyState title="Curso não encontrado" text="O curso selecionado não está disponível." />
    );
  } else if (section === "grupos" && role === "aluno") {
    // Tela do Aluno: card bonito de "Meu Grupo"
    if (isGroupDetails) {
      const group = data.grupos.find(g => String(g.idGrupo) === getPathRecordId(location.pathname));
      page = group ? (
        <GroupWorkspacePage group={group} data={data} user={user} onRefresh={() => refreshPortal()} />
      ) : <EmptyState title="Grupo não encontrado" text="Você não está vinculado a este grupo." />;
    } else {
      const myGroup = data.grupos.find(g => String(g.idGrupo) === String(studentGroupId));
      page = myGroup ? (
        <>
          <PageHeading eyebrow="MINHA ÁREA" title="Meu grupo" description="Acesse as informações do seu grupo, TCC e conversas." />
          <StudentGroupCard group={myGroup} data={data} />
        </>
      ) : <EmptyState title="Nenhum grupo vinculado" text="Você ainda não foi adicionado a um grupo." />;
    }
  } else if (role === "professor" && section === "grupos") {
    const groups = filterCollection(role, user, data, "grupos");
    const group = isGroupDetails
      ? groups.find((item) => matchesId(item.idGrupo, getPathRecordId(location.pathname)))
      : null;

    page = group ? (
      <GroupWorkspacePage
        group={group}
        data={data}
        user={user}
        onEditGroup={() => openEditor("grupos", group)}
        onDeleteGroup={
          canDelete(role, "grupos", group, user, data)
            ? () => deleteRecord("grupos", group)
            : undefined
        }
        onRefresh={() => refreshPortal()}
        onRemoveAluno={(aluno) => setAlunoParaRemover({ ...aluno, idGrupo: group.idGrupo })}
      />
    ) : isGroupDetails ? (
      <EmptyState
        title="Grupo não encontrado"
        text="O grupo não existe ou não está vinculado às suas orientações."
      />
    ) : (
      <>
        <PageHeading
          eyebrow="ÁREA DO PROFESSOR"
          title="Meus grupos"
          description="Crie grupos nas suas orientações e acompanhe alunos, TCCs e conversas em cada espaço."
          action={
            <div style={{ display: "flex", gap: "8px" }}>
              <button className="button button-secondary" onClick={() => setAvisoGeralModal(true)}>
                <Megaphone size={16} /> Aviso Geral
              </button>
              <button className="button button-primary" onClick={() => openEditor("grupos", null)}>
                Novo grupo
              </button>
            </div>
          }
        />
        <GroupCards data={data} groups={groups} />
      </>
    );
  } else if (role === "aluno" && section === "tccs") {
    page = (
      <StudentTccPage
        data={data}
        groupId={studentGroupId}
        onRefresh={() => refreshPortal()}
      />
    );
  } else if (isDetails) {
    const targetCollection = "tccs";
    const targetId = getPathRecordId(location.pathname);
    const rows = filterCollection(role, user, data, targetCollection);
    const record =
      rows.find(
        (item) =>
          String(item[COLLECTION_CONFIG[targetCollection].key]) === targetId,
      ) || null;
    page = record ? (
      <ResourcePage
        role={role}
        user={user}
        data={data}
        collection={targetCollection}
        rows={[record]}
        onEdit={(item) => openEditor(targetCollection, item)}
        onCreate={() => openEditor(targetCollection, null)}
        onDetail={(item) => setDialog({ type: "detail", collection: targetCollection, record: item })}
        search=""
        detailOnly
      />
    ) : (
      <EmptyState title="Registro não encontrado" text="Ele pode não existir ou não estar disponível para este perfil." />
    );
  } else if (collection) {
    page = (
      <ResourcePage
        role={role}
        user={user}
        data={data}
        collection={collection}
        rows={filterCollection(role, user, data, collection)}
        onEdit={(record) => openEditor(collection, record)}
        onCreate={() => openEditor(collection, null)}
        onDetail={(record) => setDialog({ type: "detail", collection, record })}
        onDelete={(record) => deleteRecord(collection, record)}
        search={search}
      />
    );
  } else {
    page = <Navigate to="/" replace />;
  }

  const pageSearchable =
    (collection && !["administradores", "etecs"].includes(collection)) ||
    section === "perfil" ||
    section === "curso-tccs";

  return (
    <div className="bee-app" data-theme={theme}>
      <aside className="app-sidebar">
        <Link className="app-brand" to="/" aria-label="BeeHub, início">
          <img src={logo} alt="BeeHub" />
        </Link>
        <div className="workspace-label">ESPAÇO DE TRABALHO</div>
        <nav className="app-navigation" aria-label="Navegação principal">
          {menu.map(({ id, label, path, icon: Icon }) => {
            return (
            <Link
              key={id}
              className={`navigation-link ${section === id ? "is-active" : ""}`}
              to={path}
            >
              <Icon size={18} strokeWidth={1.9} />
              <span>{label}</span>
              {section === id && <span className="navigation-indicator" />}
            </Link>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile-identity">
            <span className="identity-avatar">
              {role === "administrador" ? "A" : role === "professor" ? "P" : role === "aluno" ? "E" : "V"}
            </span>
            <span className="identity-copy">
              <strong>{displayName}</strong>
              <small>{ROLE_LABELS[role]}</small>
            </span>
          </div>
          <button className="switch-profile" onClick={switchProfile}>
            <LogOut size={16} /> Sair
          </button>
        </div>
      </aside>

      <main className="app-main">
        <header className="app-topbar">
          <div className="topbar-context">
            <span className="topbar-overline">BEEHUB · {ROLE_LABELS[role].toUpperCase()}</span>
            <strong>{currentTitle}</strong>
          </div>
          <div className="topbar-actions">
            {pageSearchable && (
              <label className="global-search">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar nesta página"
                  aria-label="Buscar nesta página"
                />
              </label>
            )}
            <span className="role-chip"><span /> {role === "visitante" ? "Acesso público" : "Conectado"}</span>
            <ThemeToggle />
          </div>
        </header>
        <div className="page-content">
          {flash && (
            <div className="notice notice-info" role="status">
              <span>{flash}</span>
              <button onClick={() => setFlash("")} aria-label="Fechar aviso"><X size={16} /></button>
            </div>
          )}
          {loading ? (
            <div className="portal-state" role="status">Carregando dados do servidor...</div>
          ) : loadError ? (
            <div className="portal-state portal-state-error" role="alert">
              <strong>Não foi possível abrir o BeeHub</strong>
              <p>{loadError}</p>
              <button className="button button-primary" onClick={() => refreshPortal()}>
                Tentar novamente
              </button>
            </div>
          ) : page}
        </div>
      </main>

      {dialog?.type === "detail" && (
        <DetailDialog
          role={role}
          collection={dialog.collection}
          record={dialog.record}
          data={data}
          onClose={closeDialog}
          onEdit={
            canEdit(role, dialog.collection, dialog.record, user, data)
              ? () => openEditor(dialog.collection, dialog.record)
              : undefined
          }
          onDelete={
            role === "administrador"
              ? () => deleteRecord(dialog.collection, dialog.record)
              : undefined
          }
        />
      )}
      {dialog?.type === "form" && (
        <EntityForm
          role={role}
          user={user}
          collection={dialog.collection}
          record={dialog.record}
          data={data}
          editing={dialog.editing}
          formError={formError}
          onChange={(field, value) =>
            setDialog((current) => ({
              ...current,
              record: { ...current.record, [field]: value },
            }))
          }
          onClose={closeDialog}
          onSave={saveRecord}
        />
      )}

      {/* MODAL DE AVISO GERAL */}
      {avisoGeralModal && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setAvisoGeralModal(false)}>
          <section className="entity-modal" role="dialog" aria-modal="true" style={{ maxWidth: "500px" }}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">AVISO GERAL</span>
                <h2>Enviar para todos os grupos</h2>
              </div>
              <button className="icon-action" onClick={() => setAvisoGeralModal(false)} aria-label="Fechar"><X size={19} /></button>
            </div>
            <p className="form-intro">
              Esta mensagem será enviada para todos os seus grupos de orientação. Ela aparecerá na conversa de cada grupo.
            </p>
            <form onSubmit={(e) => { e.preventDefault(); handleAvisoGeral(); }}>
              <div className="form-grid">
                <label className="form-field" style={{ gridColumn: "1 / -1" }}>
                  <span>Conteúdo do aviso</span>
                  <textarea
                    value={avisoGeralTexto}
                    onChange={(e) => setAvisoGeralTexto(e.target.value)}
                    rows={4}
                    maxLength={1000}
                    required
                    placeholder="Digite o aviso que será enviado a todos os grupos..."
                  />
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="button button-secondary" onClick={() => setAvisoGeralModal(false)} disabled={avisoGeralBusy}>
                  Cancelar
                </button>
                <button type="submit" className="button button-primary" disabled={avisoGeralBusy || !avisoGeralTexto.trim()}>
                  {avisoGeralBusy ? "Enviando..." : "Enviar Aviso"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO DE ALUNO */}
      {alunoParaRemover && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !removendoAluno && setAlunoParaRemover(null)}>
          <section className="entity-modal" role="dialog" aria-modal="true" style={{ maxWidth: "400px", textAlign: "center" }}>
            <div className="modal-heading" style={{ justifyContent: "center", marginBottom: "16px" }}>
              <AlertTriangle size={48} color="#ef4444" />
            </div>
            <h2 style={{ marginTop: 0, marginBottom: "16px" }}>Remover aluno?</h2>
            
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px", marginBottom: "24px" }}>
              {alunoParaRemover.linkFoto ? (
                <img src={alunoParaRemover.linkFoto} alt={alunoParaRemover.nome} style={{ width: "64px", height: "64px", borderRadius: "50%", objectFit: "cover" }} />
              ) : (
                <div style={{ width: "64px", height: "64px", borderRadius: "50%", backgroundColor: "var(--bg-input)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "24px" }}>A</div>
              )}
              <strong style={{ fontSize: "18px" }}>{alunoParaRemover.nome}</strong>
              <span style={{ color: "var(--text-secondary)" }}>RM {alunoParaRemover.rmAluno}</span>
            </div>

            <p style={{ marginBottom: "24px", color: "var(--text-secondary)" }}>
              Tem certeza de que deseja remover este aluno do grupo? Ele não terá mais acesso às conversas nem ao TCC deste grupo.
            </p>

            <div className="modal-actions" style={{ justifyContent: "center" }}>
              <button type="button" className="button button-secondary" onClick={() => setAlunoParaRemover(null)} disabled={removendoAluno}>
                Cancelar
              </button>
              <button type="button" className="button button-danger" onClick={confirmarRemocaoAluno} disabled={removendoAluno}>
                {removendoAluno ? "Removendo..." : "Sim, remover"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}