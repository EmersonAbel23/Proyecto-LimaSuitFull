package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.CajaTurno;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface CajaTurnoRepository extends JpaRepository<CajaTurno, Integer> {

    Optional<CajaTurno> findFirstByFechaCierreIsNullOrderByFechaAperturaDesc();

}
