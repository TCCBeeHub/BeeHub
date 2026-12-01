package com.beehub.service;

import com.beehub.entity.Grupo;
import com.beehub.entity.Orientacao;
import com.beehub.exceptions.RecursoNaoPermitidoException;
import com.beehub.repository.CursoRepository;
import com.beehub.repository.OrientacaoRepository;
import com.beehub.repository.ProfessorRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class OrientacaoServiceTest {
    private OrientacaoRepository orientacaoRepository;
    private OrientacaoService service;

    @BeforeEach
    void setUp() {
        orientacaoRepository = mock(OrientacaoRepository.class);
        service = new OrientacaoService(
                mock(CursoRepository.class),
                orientacaoRepository,
                mock(ProfessorRepository.class)
        );
    }

    @Test
    void deletesOrientationWhenNoGroupsRemain() {
        Orientacao orientacao = orientacao(List.of());
        when(orientacaoRepository.findByProfessor_RmProfessorAndCurso_IdCurso(12345L, 9L))
                .thenReturn(Optional.of(orientacao));

        service.excluirOrientacao(12345L, 9L);

        verify(orientacaoRepository).delete(orientacao);
    }

    @Test
    void blocksOrientationDeletionWhileGroupsRemain() {
        Grupo grupo = new Grupo();
        Orientacao orientacao = orientacao(List.of(grupo));
        when(orientacaoRepository.findByProfessor_RmProfessorAndCurso_IdCurso(12345L, 9L))
                .thenReturn(Optional.of(orientacao));

        assertThrows(
                RecursoNaoPermitidoException.class,
                () -> service.excluirOrientacao(12345L, 9L)
        );

        verify(orientacaoRepository, never()).delete(any(Orientacao.class));
    }

    private Orientacao orientacao(List<Grupo> grupos) {
        Orientacao orientacao = new Orientacao();
        orientacao.setGrupos(grupos);
        return orientacao;
    }
}
