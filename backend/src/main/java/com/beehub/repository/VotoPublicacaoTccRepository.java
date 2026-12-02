package com.beehub.repository;

import com.beehub.entity.VotoPublicacaoTcc;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface VotoPublicacaoTccRepository extends JpaRepository<VotoPublicacaoTcc, Long> {
    Optional<VotoPublicacaoTcc> findByTcc_CodTccAndAluno_RmAluno(Long codTcc, Long rmAluno);
    List<VotoPublicacaoTcc> findAllByTcc_CodTcc(Long codTcc);
}
