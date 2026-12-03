package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.Asistencia;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;
import java.util.List;
import java.time.LocalDate;

@Repository
public interface AsistenciaRepository extends JpaRepository<Asistencia, Integer> {

    List<Asistencia> findByEmpleadoIdEmpleadoOrderByFechaDesc(Integer idEmpleado);
    Optional<Asistencia> findFirstByEmpleadoIdEmpleadoAndFechaAndHoraSalidaIsNull(Integer idEmpleado, LocalDate fecha);
    Optional<Asistencia> findFirstByEmpleadoIdEmpleadoAndFecha(Integer idEmpleado, LocalDate fecha);
    List<Asistencia> findByFechaBetween(LocalDate inicio, LocalDate fin);
    List<Asistencia> findByEmpleadoIdEmpleadoAndFechaBetween(Integer idEmpleado, LocalDate inicio, LocalDate fin);

}
