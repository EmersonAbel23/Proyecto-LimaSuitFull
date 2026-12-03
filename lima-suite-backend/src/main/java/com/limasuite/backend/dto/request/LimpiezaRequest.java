package com.limasuite.backend.dto.request;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class LimpiezaRequest {
    @NotNull private Integer idHabitacion;
    @NotBlank private String estadoResultante; // LIMPIA o BLOQUEADA
    private String observacion;
}
