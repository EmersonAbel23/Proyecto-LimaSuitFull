package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.DetalleOrdenCompra;
import com.limasuite.backend.modelo.DetalleOrdenCompraId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface DetalleOrdenCompraRepository extends JpaRepository<DetalleOrdenCompra, DetalleOrdenCompraId> {

    List<DetalleOrdenCompra> findByOrdenCompraIdOrdenCompra(Integer idOrdenCompra);

}
