package com.beehub.dto.request;

import jakarta.validation.constraints.NotNull;

public record VotoPublicacaoTccRequestDTO(
        @NotNull
        Boolean desejaPublicar
) {
}
