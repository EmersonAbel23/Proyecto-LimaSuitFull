package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.Habitacion;
import com.limasuite.backend.enums.EstadoHabitacion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;
import java.util.List;

@Repository
public interface HabitacionRepository extends JpaRepository<Habitacion, Integer> {

    List<Habitacion> findByEstado(EstadoHabitacion estado);
    Optional<Habitacion> findByNumero(String numero);
    long countByEstado(EstadoHabitacion estado);

}
