package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.PedidoServicio;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PedidoServicioRepository extends JpaRepository<PedidoServicio, Integer> {

    List<PedidoServicio> findByReservaIdReservaOrderByFechaHoraDesc(Integer idReserva);

}
