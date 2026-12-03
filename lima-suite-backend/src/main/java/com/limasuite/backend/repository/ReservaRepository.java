package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.Reserva;
import com.limasuite.backend.enums.EstadoReserva;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ReservaRepository extends JpaRepository<Reserva, Integer> {

    List<Reserva> findByEstadoOrderByFechaRegistroDesc(EstadoReserva estado);
    long countByEstado(EstadoReserva estado);

}
