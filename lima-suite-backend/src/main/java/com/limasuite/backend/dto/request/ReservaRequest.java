package com.limasuite.backend.dto.request;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalTime;

@Data
public class ReservaRequest {
    @NotNull private Integer idCliente;
    @NotNull private Integer idHabitacion;
    @NotNull private LocalDate fechaEntrada;
    @NotNull private LocalDate fechaSalida;
    private LocalTime horaLlegadaEstimada;
    @NotNull private Integer nroHuespedes;
}
