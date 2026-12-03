package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.Usuario;
import com.limasuite.backend.enums.RolUsuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, Integer> {

    Optional<Usuario> findByUsername(String username);
    boolean existsByUsername(String username);
    boolean existsByUsernameAndIdUsuarioNot(String username, Integer idUsuario);
    long countByRolAndEstado(RolUsuario rol, String estado);

}
