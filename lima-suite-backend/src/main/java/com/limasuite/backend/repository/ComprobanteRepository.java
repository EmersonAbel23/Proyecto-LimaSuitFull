package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.Comprobante;
import com.limasuite.backend.enums.TipoComprobante;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface ComprobanteRepository extends JpaRepository<Comprobante, Integer> {

    Optional<Comprobante> findTopByTipoOrderByNumeroDesc(TipoComprobante tipo);

}
