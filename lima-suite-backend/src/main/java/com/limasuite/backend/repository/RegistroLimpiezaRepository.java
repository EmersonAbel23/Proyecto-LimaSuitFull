package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.RegistroLimpieza;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface RegistroLimpiezaRepository extends JpaRepository<RegistroLimpieza, Integer> {

    List<RegistroLimpieza> findTop20ByOrderByFechaHoraDesc();

}
