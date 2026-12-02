package com.beehub.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
        name = "voto_publicacao_tcc",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_voto_publicacao_aluno_tcc",
                columnNames = {"cod_tcc", "rm_aluno"}
        )
)
@Getter
@Setter
@NoArgsConstructor
public class VotoPublicacaoTcc {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long idVoto;

    @ManyToOne(optional = false)
    @JoinColumn(name = "cod_tcc", nullable = false)
    private Tcc tcc;

    @ManyToOne(optional = false)
    @JoinColumn(name = "rm_aluno", nullable = false)
    private Aluno aluno;

    @Column(nullable = false)
    private Boolean desejaPublicar;
}
