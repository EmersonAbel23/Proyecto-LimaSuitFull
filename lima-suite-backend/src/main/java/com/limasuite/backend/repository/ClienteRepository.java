package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.Cliente;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;
import java.util.List;

@Repository
public interface ClienteRepository extends JpaRepository<Cliente, Integer> {

    Optional<Cliente> findByNroDocumento(String nroDocumento);
    List<Cliente> findByNombresContainingIgnoreCaseOrApellidosContainingIgnoreCaseOrNroDocumentoContaining(String nombres, String apellidos, String nroDocumento);

}
