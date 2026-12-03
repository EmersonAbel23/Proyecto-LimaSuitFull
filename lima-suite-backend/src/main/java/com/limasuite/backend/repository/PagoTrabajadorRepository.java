package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.PagoTrabajador;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PagoTrabajadorRepository extends JpaRepository<PagoTrabajador, Integer> {

    List<PagoTrabajador> findByPeriodoMes(String periodoMes);
    boolean existsByEmpleadoIdEmpleadoAndPeriodoMes(Integer idEmpleado, String periodoMes);

}
