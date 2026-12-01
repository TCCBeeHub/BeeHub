package com.beehub.dto.request;

import jakarta.validation.constraints.NotBlank;

public record TccAlunoRequestAtualizarDTO(
    @NotBlank(message = "O seu TCC precisa de uma descrição")
    String descricao,
    String linkArtigo,
    String linkSite,
    String linkSlide
) {}
