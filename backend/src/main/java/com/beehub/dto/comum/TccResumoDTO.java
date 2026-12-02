package com.beehub.dto.comum;

import com.beehub.enums.StatusTcc;

import java.time.LocalDate;

public record TccResumoDTO(
        Long codTcc,
        String nomeGrupo,
        String tema,
        String descricao,
        String linkArtigo,
        String linkSite,
        String linkSlide,
        StatusTcc status,
        String feedbackOrientador,
        LocalDate dataCriacao
) {}
