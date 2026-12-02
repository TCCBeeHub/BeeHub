package com.beehub.dto.response;

import com.beehub.enums.StatusTcc;

public record VotacaoPublicacaoTccResponseDTO(
        int votosSim,
        int votosNao,
        int votosRecebidos,
        int totalAlunos,
        Boolean meuVoto,
        boolean encerrada,
        StatusTcc status
) {
}
