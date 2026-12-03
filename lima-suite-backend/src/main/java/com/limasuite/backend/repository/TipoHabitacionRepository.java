package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.TipoHabitacion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface TipoHabitacionRepository extends JpaRepository<TipoHabitacion, Integer> {

    Optional<TipoHabitacion> findByNombre(String nombre);

}
