package com.beehub.service;

import com.beehub.dto.request.VotoPublicacaoTccRequestDTO;
import com.beehub.dto.request.TccRequestDTO;
import com.beehub.dto.response.VotacaoPublicacaoTccResponseDTO;
import com.beehub.entity.Aluno;
import com.beehub.entity.Grupo;
import com.beehub.entity.Tcc;
import com.beehub.entity.VotoPublicacaoTcc;
import com.beehub.enums.StatusTcc;
import com.beehub.repository.AlunoRepository;
import com.beehub.repository.GrupoRepository;
import com.beehub.repository.TccRepository;
import com.beehub.repository.VotoPublicacaoTccRepository;
import com.beehub.security.UsuarioValidator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.*;

class TccServiceTest {
    private GrupoRepository grupoRepository;
    private TccRepository tccRepository;
    private AlunoRepository alunoRepository;
    private VotoPublicacaoTccRepository votoRepository;
    private UsuarioValidator usuarioValidator;
    private TccService service;

    @BeforeEach
    void setUp() {
        grupoRepository = mock(GrupoRepository.class);
        tccRepository = mock(TccRepository.class);
        alunoRepository = mock(AlunoRepository.class);
        votoRepository = mock(VotoPublicacaoTccRepository.class);
        usuarioValidator = mock(UsuarioValidator.class);
        service = new TccService(
                grupoRepository,
                tccRepository,
                alunoRepository,
                votoRepository,
                usuarioValidator
        );
    }

    @Test
    void createsAnIncompleteDraftWithoutRequiringAThemeOrValidUrls() {
        Grupo grupo = new Grupo();
        grupo.setIdGrupo(70L);
        grupo.setNomeGrupo("BeeHub");
        when(grupoRepository.findByIdGrupo(70L)).thenReturn(Optional.of(grupo));
        when(tccRepository.save(any(Tcc.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var result = service.criarTcc(
                new TccRequestDTO("", "", "not a url", "", ""),
                70L,
                1L
        );

        assertEquals("", result.tema());
        assertEquals("", result.descricao());
        assertEquals("not a url", result.linkArtigo());
        verify(tccRepository, never()).existsByTemaIgnoreCase(anyString());
    }

    @Test
    void updatesExistingVoteWithoutCountingItAsAnotherStudent() {
        Tcc tcc = tccWithStudents(1L, 2L);
        Aluno voter = tcc.getGrupo().getAlunos().get(0);
        VotoPublicacaoTcc existingVote = vote(tcc, voter, false);
        when(tccRepository.findByCodTcc(50L)).thenReturn(Optional.of(tcc));
        when(alunoRepository.findByRmAluno(1L)).thenReturn(Optional.of(voter));
        when(votoRepository.findByTcc_CodTccAndAluno_RmAluno(50L, 1L))
                .thenReturn(Optional.of(existingVote));
        when(votoRepository.findAllByTcc_CodTcc(50L)).thenReturn(List.of(existingVote));

        VotacaoPublicacaoTccResponseDTO result = service.votarPublicacao(
                50L,
                new VotoPublicacaoTccRequestDTO(true),
                1L
        );

        assertTrue(existingVote.getDesejaPublicar());
        assertEquals(1, result.votosRecebidos());
        assertEquals(1, result.votosSim());
        assertFalse(result.encerrada());
        verify(votoRepository).save(existingVote);
        verify(tccRepository, never()).save(tcc);
    }

    @Test
    void closesVotingWithoutPublishingWhenAllVotesDoNotFormAMajority() {
        Tcc tcc = tccWithStudents(1L, 2L);
        Aluno voter = tcc.getGrupo().getAlunos().get(1);
        VotoPublicacaoTcc otherVote = vote(tcc, tcc.getGrupo().getAlunos().get(0), true);
        VotoPublicacaoTcc currentVote = vote(tcc, voter, false);
        when(tccRepository.findByCodTcc(50L)).thenReturn(Optional.of(tcc));
        when(alunoRepository.findByRmAluno(2L)).thenReturn(Optional.of(voter));
        when(votoRepository.findByTcc_CodTccAndAluno_RmAluno(50L, 2L))
                .thenReturn(Optional.of(currentVote));
        when(votoRepository.findAllByTcc_CodTcc(50L))
                .thenReturn(List.of(otherVote, currentVote));

        VotacaoPublicacaoTccResponseDTO result = service.votarPublicacao(
                50L,
                new VotoPublicacaoTccRequestDTO(false),
                2L
        );

        assertTrue(result.encerrada());
        assertEquals(StatusTcc.APROVADO, result.status());
        assertEquals(1, result.votosSim());
        assertEquals(1, result.votosNao());
        assertTrue(Boolean.TRUE.equals(tcc.getVotacaoPublicacaoEncerrada()));
        verify(tccRepository).save(tcc);
    }

    @Test
    void publishesOnlyAfterEveryCurrentStudentVotesAndMostVoteYes() {
        Tcc tcc = tccWithStudents(1L, 2L, 3L);
        List<Aluno> alunos = tcc.getGrupo().getAlunos();
        Aluno voter = alunos.get(2);
        VotoPublicacaoTcc firstVote = vote(tcc, alunos.get(0), true);
        VotoPublicacaoTcc secondVote = vote(tcc, alunos.get(1), true);
        VotoPublicacaoTcc currentVote = vote(tcc, voter, false);
        when(tccRepository.findByCodTcc(50L)).thenReturn(Optional.of(tcc));
        when(alunoRepository.findByRmAluno(3L)).thenReturn(Optional.of(voter));
        when(votoRepository.findByTcc_CodTccAndAluno_RmAluno(50L, 3L))
                .thenReturn(Optional.of(currentVote));
        when(votoRepository.findAllByTcc_CodTcc(50L))
                .thenReturn(List.of(firstVote, secondVote, currentVote));

        VotacaoPublicacaoTccResponseDTO result = service.votarPublicacao(
                50L,
                new VotoPublicacaoTccRequestDTO(true),
                3L
        );

        assertEquals(StatusTcc.PUBLICADO, result.status());
        assertTrue(result.encerrada());
        assertEquals(3, result.votosSim());
        assertEquals(StatusTcc.PUBLICADO, tcc.getStatus());
        verify(tccRepository).save(tcc);
    }

    private Tcc tccWithStudents(Long... rms) {
        Grupo grupo = new Grupo();
        List<Aluno> alunos = java.util.Arrays.stream(rms)
                .map(rm -> {
                    Aluno aluno = new Aluno();
                    aluno.setRmAluno(rm);
                    aluno.setGrupo(grupo);
                    return aluno;
                })
                .toList();
        grupo.setAlunos(alunos);

        Tcc tcc = new Tcc();
        tcc.setCodTcc(50L);
        tcc.setGrupo(grupo);
        tcc.setStatus(StatusTcc.APROVADO);
        tcc.setVotacaoPublicacaoEncerrada(false);
        return tcc;
    }

    private VotoPublicacaoTcc vote(Tcc tcc, Aluno aluno, boolean desejaPublicar) {
        VotoPublicacaoTcc vote = new VotoPublicacaoTcc();
        vote.setTcc(tcc);
        vote.setAluno(aluno);
        vote.setDesejaPublicar(desejaPublicar);
        return vote;
    }
}
