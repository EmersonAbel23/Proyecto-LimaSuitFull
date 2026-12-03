package com.limasuite.backend.dto.request;
import com.limasuite.backend.enums.EstadoHabitacion;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class HabitacionRequest {
    @NotNull private Integer idTipoHabitacion;
    @NotBlank private String numero;
    @NotNull private Integer piso;
    private EstadoHabitacion estado = EstadoHabitacion.LIBRE;
    private Boolean habilitada = true;
    private String motivoBloqueo;
}
