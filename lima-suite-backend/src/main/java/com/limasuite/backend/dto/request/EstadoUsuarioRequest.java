package com.limasuite.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

@Data
public class EstadoUsuarioRequest {
    @NotBlank
    @Pattern(regexp = "ACTIVO|INACTIVO")
    private String estado;
}
