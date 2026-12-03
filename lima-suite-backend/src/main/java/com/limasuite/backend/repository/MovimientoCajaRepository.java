package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.MovimientoCaja;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MovimientoCajaRepository extends JpaRepository<MovimientoCaja, Integer> {

    List<MovimientoCaja> findByCajaTurnoIdCajaTurnoOrderByFechaHoraDesc(Integer idCajaTurno);

}
