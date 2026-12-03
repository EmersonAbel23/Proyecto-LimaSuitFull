package com.limasuite.backend.repository;

import com.limasuite.backend.modelo.ReservaHabitacion;
import com.limasuite.backend.modelo.ReservaHabitacionId;
import com.limasuite.backend.enums.EstadoReserva;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.Optional;
import java.util.List;

@Repository
public interface ReservaHabitacionRepository extends JpaRepository<ReservaHabitacion, ReservaHabitacionId> {

    Optional<ReservaHabitacion> findFirstByHabitacionIdHabitacionAndCheckinRealIsNotNullAndCheckoutRealIsNullOrderByCheckinRealDesc(
            Integer idHabitacion);
    List<ReservaHabitacion> findByReservaIdReserva(Integer idReserva);
    List<ReservaHabitacion> findByCheckoutRealIsNotNullOrderByCheckoutRealDesc();

    @Query("select rh from ReservaHabitacion rh where rh.habitacion.idHabitacion = :idHabitacion "
            + "and rh.reserva.estado = :estado and rh.checkoutReal is null "
            + "and rh.reserva.fechaSalida > :hoy "
            + "order by rh.reserva.fechaEntrada asc")
    List<ReservaHabitacion> findByHabitacionAndReservaEstado(
            @Param("idHabitacion") Integer idHabitacion,
            @Param("estado") EstadoReserva estado,
            @Param("hoy") LocalDate hoy);
}
