package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.Empleado;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface EmpleadoRepository extends JpaRepository<Empleado, Integer> {

    Optional<Empleado> findByNroDocumento(String nroDocumento);
    Optional<Empleado> findByUsuarioIdUsuario(Integer idUsuario);
    Optional<Empleado> findByUsuarioUsername(String username);

}
