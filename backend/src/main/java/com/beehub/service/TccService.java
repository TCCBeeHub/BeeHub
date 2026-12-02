package com.beehub.service;

import com.beehub.dto.comum.TccResumoDTO;
import com.beehub.dto.request.TccRequestDTO;
import com.beehub.dto.request.VotoPublicacaoTccRequestDTO;
import com.beehub.dto.request.TccAlunoRequestAtualizarDTO;
import com.beehub.dto.response.TccPublicadoResponseDTO;
import com.beehub.dto.response.TccResponseDTO;
import com.beehub.dto.response.TccStatusResponseDTO;
import com.beehub.dto.response.TccOrientacaoDTO;
import com.beehub.dto.response.VotacaoPublicacaoTccResponseDTO;
import com.beehub.dto.update.TccRequestAtualizarDTO;
import com.beehub.entity.Aluno;
import com.beehub.entity.Grupo;
import com.beehub.entity.Tcc;
import com.beehub.entity.VotoPublicacaoTcc;
import com.beehub.enums.StatusTcc;
import com.beehub.exceptions.*;
import com.beehub.repository.AlunoRepository;
import com.beehub.repository.GrupoRepository;
import com.beehub.repository.TccRepository;
import com.beehub.repository.VotoPublicacaoTccRepository;
import com.beehub.security.UsuarioValidator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Month;
import java.net.URI;
import java.util.List;
import java.util.Set;

import java.time.LocalDate;

@Service
public class TccService {
    private final GrupoRepository grupoRepository;
    private final TccRepository tccRepository;
    private final AlunoRepository alunoRepository;
    private final VotoPublicacaoTccRepository votoRepository;
    private final UsuarioValidator usuarioValidator;

    public TccService(GrupoRepository grupoRepository,
                      TccRepository tccRepository,
                      AlunoRepository alunoRepository,
                      VotoPublicacaoTccRepository votoRepository,
                      UsuarioValidator usuarioValidator){
        this.grupoRepository = grupoRepository;
        this.tccRepository = tccRepository;
        this.alunoRepository = alunoRepository;
        this.votoRepository = votoRepository;
        this.usuarioValidator = usuarioValidator;
    }

    @Transactional
    public TccResumoDTO criarTcc(TccRequestDTO dto, Long idGrupo, Long rmAluno){
        String temaNormalizado = dto.tema() == null ? "" : dto.tema().trim();
        String descricao = dto.descricao() == null ? "" : dto.descricao().trim();

        Grupo grupo = grupoRepository.findByIdGrupo(idGrupo)
                .orElseThrow(() -> new GrupoNaoEncontradoException("Grupo não encontrado!"));

        usuarioValidator.validarAlunoGrupo(grupo, rmAluno);

        if(grupo.getTcc() != null){
            throw new GrupoContemTccException("Este grupo já possui um TCC!");
        }

        if(!temaNormalizado.isBlank() && tccRepository.existsByTemaIgnoreCase(temaNormalizado)){
            throw new TemaJaUtilizadoException("Outro TCC já adotou este tema!");
        }

        Tcc novoTcc = new Tcc();

        novoTcc.setTema(temaNormalizado);
        novoTcc.setDescricao(descricao);
        novoTcc.setLinkArtigo(normalizarOpcional(dto.linkArtigo()));
        novoTcc.setLinkSite(normalizarOpcional(dto.linkSite()));
        novoTcc.setLinkSlide(normalizarOpcional(dto.linkSlide()));
        novoTcc.setDataCriacao(LocalDate.now());
        novoTcc.setStatus(StatusTcc.EM_ANDAMENTO);
        novoTcc.setVotacaoPublicacaoEncerrada(false);
        novoTcc.setGrupo(grupo);

        Tcc salvarTcc = tccRepository.save(novoTcc);

        return new TccResumoDTO(
                salvarTcc.getCodTcc(),
                salvarTcc.getGrupo().getNomeGrupo(),
                salvarTcc.getTema(),
                salvarTcc.getDescricao(),
                salvarTcc.getLinkArtigo(),
                salvarTcc.getLinkSite(),
                salvarTcc.getLinkSlide(),
                salvarTcc.getStatus(),
                null,
                salvarTcc.getDataCriacao()
        );
    }

    @Transactional
    public TccResponseDTO atualizarTcc(TccAlunoRequestAtualizarDTO dto, Long idGrupo, Long rmAluno){
        String novaDescricao = dto.descricao();
        String novoLinkArtigoNormalizado = dto.linkArtigo();
        String novoLinkSiteNormalizado = dto.linkSite();
        String novoLinkSlideNormalizado = dto.linkSlide();

        Grupo grupo = grupoRepository.findByIdGrupo(idGrupo)
                .orElseThrow(() -> new GrupoNaoEncontradoException("Grupo não encontrado!"));

        usuarioValidator.validarAlunoGrupo(grupo, rmAluno);

        Tcc atualizarTcc = tccRepository.findByGrupo_IdGrupo(idGrupo)
                .orElseThrow(() -> new TccNaoEncontradoException("TCC não encontrado!"));

        if (atualizarTcc.getStatus() != StatusTcc.EM_ANDAMENTO
                && atualizarTcc.getStatus() != StatusTcc.REPROVADO) {
            throw new RecursoNaoPermitidoException(
                    "O TCC só pode ser editado enquanto está em andamento ou após uma reprovação."
            );
        }

        if (dto.tema() != null) {
            atualizarTcc.setTema(dto.tema().trim());
        }
        if(novaDescricao != null){
            atualizarTcc.setDescricao(novaDescricao.trim());
        }

        if(novoLinkArtigoNormalizado != null){
            atualizarTcc.setLinkArtigo(novoLinkArtigoNormalizado.trim());
        }

        if(novoLinkSiteNormalizado != null){
            atualizarTcc.setLinkSite(novoLinkSiteNormalizado.trim());
        }

        if(novoLinkSlideNormalizado != null){
            atualizarTcc.setLinkSlide(novoLinkSlideNormalizado.trim());
        }

        Tcc salvarTcc = tccRepository.save(atualizarTcc);

        return new TccResponseDTO(
                salvarTcc.getCodTcc(),
                salvarTcc.getGrupo().getNomeGrupo(),
                salvarTcc.getTema(),
                salvarTcc.getDescricao(),
                salvarTcc.getGrupo().getLinkFoto(),
                salvarTcc.getLinkArtigo(),
                salvarTcc.getLinkSite(),
                salvarTcc.getLinkSlide()
        );
    }

    @Transactional(readOnly = true)
    public TccOrientacaoDTO listarTccDoGrupoParaProfessor(Long idGrupo, Long rmProfessor) {
        Grupo grupo = grupoRepository.findByIdGrupo(idGrupo)
                .orElseThrow(() -> new GrupoNaoEncontradoException("Grupo não encontrado!"));
        usuarioValidator.validarProfessorGrupo(grupo, rmProfessor);

        Tcc tcc = tccRepository.findByGrupo_IdGrupo(idGrupo)
                .orElseThrow(() -> new TccNaoEncontradoException("Este grupo ainda não possui TCC."));
        return new TccOrientacaoDTO(tcc);
    }

    @Transactional
    public TccOrientacaoDTO atualizarTccDoGrupoParaProfessor(
            TccRequestAtualizarDTO dto, Long idGrupo, Long rmProfessor) {
        Grupo grupo = grupoRepository.findByIdGrupo(idGrupo)
                .orElseThrow(() -> new GrupoNaoEncontradoException("Grupo não encontrado!"));
        usuarioValidator.validarProfessorGrupo(grupo, rmProfessor);

        Tcc tcc = tccRepository.findByGrupo_IdGrupo(idGrupo)
                .orElseThrow(() -> new TccNaoEncontradoException("Este grupo ainda não possui TCC."));

        if (dto.feedbackOrientador() != null) {
            tcc.setFeedbackOrientador(dto.feedbackOrientador().trim());
        }
        if (dto.linkArtigo() != null) {
            tcc.setLinkArtigo(dto.linkArtigo().trim());
        }
        if (dto.linkSite() != null) {
            tcc.setLinkSite(dto.linkSite().trim());
        }
        if (dto.linkSlide() != null) {
            tcc.setLinkSlide(dto.linkSlide().trim());
        }

        return new TccOrientacaoDTO(tccRepository.save(tcc));
    }

    @Transactional(readOnly = true)
    public TccResumoDTO listarTccPublico(Long codTcc){

        Tcc tcc = tccRepository.findByCodTcc(codTcc)
                .orElseThrow(() -> new TccNaoEncontradoException("Seu grupo não possui TCC!"));

        if (tcc.getStatus() != StatusTcc.APROVADO && tcc.getStatus() != StatusTcc.PUBLICADO) {
            throw new TccNaoPublicadoException("Este TCC não está disponível para visualização pública!");
        }

        return new TccResumoDTO(
                tcc.getCodTcc(),
                tcc.getGrupo().getNomeGrupo(),
                tcc.getTema(),
                tcc.getDescricao(),
                tcc.getLinkArtigo(),
                tcc.getLinkSite(),
                tcc.getLinkSlide(),
                tcc.getStatus(),
                null,
                tcc.getDataCriacao()
        );
    }

    @Transactional(readOnly = true)
    public TccResumoDTO listarTccDoGrupo(Long idGrupo, Long rmUsuario){
        Grupo grupo = grupoRepository.findByIdGrupo(idGrupo)
                .orElseThrow(() -> new GrupoNaoEncontradoException("Grupo não encontrado!"));

        Tcc tcc = tccRepository.findByGrupo_IdGrupo(idGrupo)
                .orElseThrow(() -> new TccNaoEncontradoException("Seu grupo não possui TCC!"));

        usuarioValidator.validarAcessoAoTcc(grupo, rmUsuario);

        return new TccResumoDTO(
                tcc.getCodTcc(),
                tcc.getGrupo().getNomeGrupo(),
                tcc.getTema(),
                tcc.getDescricao(),
                tcc.getLinkArtigo(),
                tcc.getLinkSite(),
                tcc.getLinkSlide(),
                tcc.getStatus(),
                tcc.getFeedbackOrientador(),
                tcc.getDataCriacao()
        );
    }

    @Transactional(readOnly = true)
    public List<TccPublicadoResponseDTO> listarTccsPublicos() {

        return tccRepository.findAllByStatus(StatusTcc.PUBLICADO)
                .stream()
                .map(TccPublicadoResponseDTO::new)
                .toList();
    }

    @Transactional
    public TccStatusResponseDTO entregarTcc(Long codTcc, Long rmAluno){
        Tcc tcc = tccRepository.findByCodTcc(codTcc)
                .orElseThrow(() -> new TccNaoEncontradoException("TCC não encontrado"));

        usuarioValidator.validarAlunoGrupo(tcc.getGrupo(), rmAluno);

        if(tcc.getStatus() != StatusTcc.EM_ANDAMENTO && tcc.getStatus() != StatusTcc.REPROVADO){
            throw new TccJaEntregueException("Este TCC já foi enviado para avaliação ou finalizado!");
        }

        validarTccCompleto(tcc);

        LocalDate validarEntrega = LocalDate.of(LocalDate.now().getYear(), Month.OCTOBER, 30);

        if(LocalDate.now().isBefore(validarEntrega)){
            throw new RecursoNaoPermitidoException("A entrega dos trabalhos será liberada após 30/10!");
        }

        tcc.setStatus(StatusTcc.ENTREGUE);

        Tcc entregarTcc = tccRepository.save(tcc);

        return new TccStatusResponseDTO(
                entregarTcc.getGrupo().getNomeGrupo(),
                entregarTcc.getTema(),
                entregarTcc.getStatus()
        );
    }

    @Transactional
    public TccStatusResponseDTO aprovarTcc(Long codTcc, Long rmProfessor){
        Tcc tcc = tccRepository.findByCodTcc(codTcc)
                .orElseThrow(() -> new TccNaoEncontradoException("TCC não encontrado!"));

        validarProfessorGrupo(tcc.getGrupo(), rmProfessor);

        if(tcc.getStatus() != StatusTcc.ENTREGUE){
            throw new TccNaoFoiEntregueException("TCC não foi entregue!");
        }

        LocalDate validarAprovacao = LocalDate.of(LocalDate.now().getYear(), Month.NOVEMBER, 20);

        if(LocalDate.now().isBefore(validarAprovacao)){
            throw new TccAindaNaoPodeSerAvaliadoException("A aprovação será feita após a banca final!");
        }

        tcc.setStatus(StatusTcc.APROVADO);
        tccRepository.save(tcc);

        return new TccStatusResponseDTO(
                tcc.getGrupo().getNomeGrupo(),
                tcc.getTema(),
                tcc.getStatus()
        );
    }

    @Transactional
    public TccStatusResponseDTO reprovarTcc(Long codTcc, Long rmProfessor){
        Tcc tcc = tccRepository.findByCodTcc(codTcc)
                .orElseThrow(() -> new TccNaoEncontradoException("TCC não encontrado!"));

        validarProfessorGrupo(tcc.getGrupo(), rmProfessor);

        if(tcc.getStatus() != StatusTcc.ENTREGUE){
            throw new TccNaoFoiEntregueException("TCC não foi entregue!");
        }

        LocalDate validarReprovacao = LocalDate.of(LocalDate.now().getYear(), Month.NOVEMBER, 20);

        if(LocalDate.now().isBefore(validarReprovacao)){
            throw new TccAindaNaoPodeSerAvaliadoException("A aprovação será feita após a banca final!");
        }

        tcc.setStatus(StatusTcc.REPROVADO);
        tccRepository.save(tcc);

        return new TccStatusResponseDTO(
                tcc.getGrupo().getNomeGrupo(),
                tcc.getTema(),
                tcc.getStatus()
        );
    }

    @Transactional
    public TccStatusResponseDTO publicarTcc(Long codTcc, Long rmProfessor){
        Tcc tcc = tccRepository.findByCodTcc(codTcc)
                .orElseThrow(() -> new TccNaoEncontradoException("TCC não encontrado!"));

        validarProfessorGrupo(tcc.getGrupo(), rmProfessor);

        if(tcc.getStatus() != StatusTcc.PUBLICADO){
            throw new RecursoNaoPermitidoException(
                    "A publicação é decidida pela votação dos alunos do grupo."
            );
        }

        return new TccStatusResponseDTO(
                tcc.getGrupo().getNomeGrupo(),
                tcc.getTema(),
                tcc.getStatus()
        );
    }

    @Transactional(readOnly = true)
    public VotacaoPublicacaoTccResponseDTO obterVotacaoPublicacao(Long codTcc, Long rmAluno){
        Tcc tcc = buscarTcc(codTcc);
        usuarioValidator.validarAlunoGrupo(tcc.getGrupo(), rmAluno);
        validarStatusVotacao(tcc);
        return criarResumoVotacao(tcc, rmAluno);
    }

    @Transactional
    public VotacaoPublicacaoTccResponseDTO votarPublicacao(
            Long codTcc,
            VotoPublicacaoTccRequestDTO dto,
            Long rmAluno
    ){
        Tcc tcc = buscarTcc(codTcc);
        usuarioValidator.validarAlunoGrupo(tcc.getGrupo(), rmAluno);
        validarStatusVotacao(tcc);
        if(tcc.getStatus() != StatusTcc.APROVADO
                || Boolean.TRUE.equals(tcc.getVotacaoPublicacaoEncerrada())){
            throw new RecursoNaoPermitidoException("A votação para este TCC está encerrada.");
        }

        List<Aluno> alunos = tcc.getGrupo().getAlunos();
        if(alunos == null || alunos.isEmpty()){
            throw new RecursoNaoPermitidoException("Não há alunos no grupo para votar.");
        }

        Aluno aluno = alunoRepository.findByRmAluno(rmAluno)
                .orElseThrow(() -> new UsuarioNaoEncontradoException("Aluno não encontrado!"));
        VotoPublicacaoTcc voto = votoRepository
                .findByTcc_CodTccAndAluno_RmAluno(codTcc, rmAluno)
                .orElseGet(VotoPublicacaoTcc::new);
        voto.setTcc(tcc);
        voto.setAluno(aluno);
        voto.setDesejaPublicar(dto.desejaPublicar());
        votoRepository.save(voto);

        List<VotoPublicacaoTcc> votos = votosDosAlunosAtuais(tcc);
        if(votos.size() >= alunos.size()){
            int votosSim = (int) votos.stream()
                    .filter(item -> Boolean.TRUE.equals(item.getDesejaPublicar()))
                    .count();
            tcc.setVotacaoPublicacaoEncerrada(true);
            if(votosSim > alunos.size() / 2){
                tcc.setStatus(StatusTcc.PUBLICADO);
            }
            tccRepository.save(tcc);
        }

        return criarResumoVotacao(tcc, rmAluno);
    }

    private Tcc buscarTcc(Long codTcc){
        return tccRepository.findByCodTcc(codTcc)
                .orElseThrow(() -> new TccNaoEncontradoException("TCC não encontrado!"));
    }

    private void validarStatusVotacao(Tcc tcc){
        if(tcc.getStatus() != StatusTcc.APROVADO && tcc.getStatus() != StatusTcc.PUBLICADO){
            throw new RecursoNaoPermitidoException(
                    "A votação só está disponível após a aprovação do TCC."
            );
        }
    }

    private VotacaoPublicacaoTccResponseDTO criarResumoVotacao(Tcc tcc, Long rmAluno){
        List<Aluno> alunos = tcc.getGrupo().getAlunos();
        int totalAlunos = alunos == null ? 0 : alunos.size();
        List<VotoPublicacaoTcc> votos = votosDosAlunosAtuais(tcc);
        int votosSim = (int) votos.stream()
                .filter(voto -> Boolean.TRUE.equals(voto.getDesejaPublicar()))
                .count();
        int votosNao = votos.size() - votosSim;
        Boolean meuVoto = votos.stream()
                .filter(voto -> voto.getAluno().getRmAluno().equals(rmAluno))
                .map(VotoPublicacaoTcc::getDesejaPublicar)
                .findFirst()
                .orElse(null);
        boolean encerrada = Boolean.TRUE.equals(tcc.getVotacaoPublicacaoEncerrada())
                || tcc.getStatus() == StatusTcc.PUBLICADO;
        return new VotacaoPublicacaoTccResponseDTO(
                votosSim,
                votosNao,
                votos.size(),
                totalAlunos,
                meuVoto,
                encerrada,
                tcc.getStatus()
        );
    }

    private List<VotoPublicacaoTcc> votosDosAlunosAtuais(Tcc tcc){
        List<Aluno> alunos = tcc.getGrupo().getAlunos();
        if(alunos == null || alunos.isEmpty()){
            return List.of();
        }
        Set<Long> rmsAlunos = alunos.stream()
                .map(Aluno::getRmAluno)
                .collect(java.util.stream.Collectors.toSet());
        return votoRepository.findAllByTcc_CodTcc(tcc.getCodTcc()).stream()
                .filter(voto -> rmsAlunos.contains(voto.getAluno().getRmAluno()))
                .toList();
    }

    private void validarTccCompleto(Tcc tcc){
        if(tcc.getTema() == null || tcc.getTema().isBlank()
                || tcc.getDescricao() == null || tcc.getDescricao().isBlank()
                || !isValidHttpUrl(tcc.getLinkArtigo())
                || !isValidHttpUrl(tcc.getLinkSlide())
                || !isValidHttpUrl(tcc.getLinkSite())){
            throw new RecursoNaoPermitidoException(
                    "Preencha tema, descrição e os três links com URLs válidas antes de enviar o TCC."
            );
        }
    }

    private boolean isValidHttpUrl(String value){
        if(value == null || value.isBlank()){
            return false;
        }
        try{
            URI uri = URI.create(value.trim());
            String scheme = uri.getScheme();
            return uri.getHost() != null
                    && scheme != null
                    && Set.of("http", "https").contains(scheme.toLowerCase());
        }catch(IllegalArgumentException ex){
            return false;
        }
    }

    private String normalizarOpcional(String value){
        return value == null || value.isBlank() ? null : value.trim();
    }

    @Transactional
    public void excluirTcc(Long idGrupo, Long rmProfessor) {

        Tcc tcc = tccRepository.findByGrupo_IdGrupo(idGrupo)
                .orElseThrow(() -> new TccNaoEncontradoException("TCC não encontrado!"));

        validarProfessorGrupo(tcc.getGrupo(), rmProfessor);

        tccRepository.delete(tcc);
    }

    private void validarProfessorGrupo(Grupo grupo, Long rmProfessor){
        if(!grupo.getOrientacao().getProfessor().getRmProfessor().equals(rmProfessor)){
            throw new OrientadorInvalidoException("Você não orienta este grupo!");
        }
    }
}
