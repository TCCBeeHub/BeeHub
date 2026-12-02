package com.beehub.dto.request;

import jakarta.validation.constraints.NotNull;

public record TccRequestDTO(
    @NotNull(message = "O tema do TCC não pode ser nulo")
    String tema,

    String descricao,
    String linkArtigo,
    String linkSite,
    String linkSlide
) {}
