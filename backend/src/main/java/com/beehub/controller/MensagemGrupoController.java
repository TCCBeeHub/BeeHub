package com.beehub.controller;

import com.beehub.dto.request.MensagemGrupoRequestDTO;
import com.beehub.dto.response.MensagemGrupoResponseDTO;
import com.beehub.enums.TipoRemetenteMensagem;
import com.beehub.exceptions.AcessoNaoPermitidoException;
import com.beehub.security.SessaoValidator;
import com.beehub.service.MensagemGrupoService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/conversa")
@RequiredArgsConstructor
public class MensagemGrupoController {
    private final MensagemGrupoService mensagemService;
    private final SessaoValidator sessaoValidator;

    @GetMapping("/grupo/{idGrupo}")
    @ResponseStatus(HttpStatus.OK)
    public List<MensagemGrupoResponseDTO> listar(@PathVariable Long idGrupo,
                                                 HttpSession session) {
        TipoRemetenteMensagem tipo = tipoRemetente(session);
        Long rm = tipo == TipoRemetenteMensagem.PROFESSOR
                ? sessaoValidator.validarProfessorLogado(session)
                : sessaoValidator.validarAlunoLogado(session);
        return mensagemService.listar(idGrupo, rm, tipo);
    }

    @PostMapping("/geral")
    @ResponseStatus(HttpStatus.CREATED)
    public void enviarMensagemParaTodosOsGrupos(@Valid @RequestBody MensagemGrupoRequestDTO dto,
                                                HttpSession session){
        Long rmProfessor = sessaoValidator.validarProfessorLogado(session);
        mensagemService.enviarParaTodosOsGrupos(rmProfessor, dto.conteudo());
    }

    @PostMapping("/grupo/{idGrupo}")
    @ResponseStatus(HttpStatus.CREATED)
    public MensagemGrupoResponseDTO enviar(@PathVariable Long idGrupo,
                                           @Valid @RequestBody MensagemGrupoRequestDTO dto,
                                           HttpSession session) {
        TipoRemetenteMensagem tipo = tipoRemetente(session);
        Long rm = tipo == TipoRemetenteMensagem.PROFESSOR
                ? sessaoValidator.validarProfessorLogado(session)
                : sessaoValidator.validarAlunoLogado(session);
        return mensagemService.enviar(idGrupo, rm, tipo, dto);
    }


    @PutMapping("/grupo/{idGrupo}/{idMensagem}")
    @ResponseStatus(HttpStatus.OK)
    public MensagemGrupoResponseDTO editar(@PathVariable Long idGrupo,
                                           @PathVariable Long idMensagem,
                                           @Valid @RequestBody MensagemGrupoRequestDTO dto,
                                           HttpSession session) {
        TipoRemetenteMensagem tipo = tipoRemetente(session);
        Long rm = tipo == TipoRemetenteMensagem.PROFESSOR
                ? sessaoValidator.validarProfessorLogado(session)
                : sessaoValidator.validarAlunoLogado(session);

        // CORREÇÃO AQUI: Passando rm na 2ª posição e idMensagem na 3ª
        return mensagemService.editar(idGrupo, rm, idMensagem, tipo, dto.conteudo());
    }

    @DeleteMapping("/grupo/{idGrupo}/{idMensagem}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long idGrupo,
                        @PathVariable Long idMensagem,
                        HttpSession session) {
        TipoRemetenteMensagem tipo = tipoRemetente(session);
        Long rm = tipo == TipoRemetenteMensagem.PROFESSOR
                ? sessaoValidator.validarProfessorLogado(session)
                : sessaoValidator.validarAlunoLogado(session);
        mensagemService.excluir(idGrupo, idMensagem, rm, tipo);
    }

    private TipoRemetenteMensagem tipoRemetente(HttpSession session) {
        if (session.getAttribute(SessaoValidator.PROFESSOR) != null) {
            return TipoRemetenteMensagem.PROFESSOR;
        }
        if (session.getAttribute(SessaoValidator.ALUNO) != null) {
            return TipoRemetenteMensagem.ALUNO;
        }
        throw new AcessoNaoPermitidoException(
                "A conversa está disponível somente para alunos e professores vinculados ao grupo."
        );
    }
}
