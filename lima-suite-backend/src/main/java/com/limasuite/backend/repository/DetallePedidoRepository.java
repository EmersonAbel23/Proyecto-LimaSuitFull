package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.DetallePedido;
import com.limasuite.backend.modelo.DetallePedidoId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface DetallePedidoRepository extends JpaRepository<DetallePedido, DetallePedidoId> {

    List<DetallePedido> findByPedidoIdPedido(Integer idPedido);

}
