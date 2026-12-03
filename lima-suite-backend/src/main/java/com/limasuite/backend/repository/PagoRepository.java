package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.Pago;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PagoRepository extends JpaRepository<Pago, Integer> {

    List<Pago> findByReservaIdReserva(Integer idReserva);
    List<Pago> findByCajaTurnoIdCajaTurno(Integer idCajaTurno);

}
