package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.DetalleCotizacion;
import com.limasuite.backend.modelo.DetalleCotizacionId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DetalleCotizacionRepository extends JpaRepository<DetalleCotizacion, DetalleCotizacionId> {

}
