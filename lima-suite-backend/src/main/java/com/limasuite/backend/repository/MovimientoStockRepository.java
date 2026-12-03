package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.MovimientoStock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface MovimientoStockRepository extends JpaRepository<MovimientoStock, Integer> {

    List<MovimientoStock> findTop30ByOrderByFechaHoraDesc();

}
