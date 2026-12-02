package com.beehub.dto.request;

public record TccAlunoRequestAtualizarDTO(
    String tema,
    String descricao,
    String linkArtigo,
    String linkSite,
    String linkSlide
) {}
