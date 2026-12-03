package com.limasuite.backend.modelo;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.*;
import java.io.Serializable;

@Embeddable
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @EqualsAndHashCode
public class ReservaHabitacionId implements Serializable {
    @Column(name = "id_reserva")
    private Integer idReserva;

    @Column(name = "id_habitacion")
    private Integer idHabitacion;
}
