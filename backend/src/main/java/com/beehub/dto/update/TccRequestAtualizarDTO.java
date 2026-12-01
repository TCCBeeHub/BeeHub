package com.beehub.dto.update;

import jakarta.validation.constraints.NotBlank;

public record TccRequestAtualizarDTO(
    @NotBlank(message = "O seu TCC precisa de uma descrição")
    String descricao,
    String linkArtigo,
    String linkSite,
    String linkSlide,
    String feedbackOrientador
) {}
