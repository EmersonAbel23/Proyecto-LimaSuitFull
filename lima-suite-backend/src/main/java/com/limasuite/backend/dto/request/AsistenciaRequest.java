package com.limasuite.backend.dto.request;

import com.limasuite.backend.enums.EstadoAsistencia;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class AsistenciaRequest {
    @NotNull private LocalDate fecha;
    @NotNull private EstadoAsistencia estado;
}
