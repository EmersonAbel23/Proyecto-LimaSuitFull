package com.limasuite.backend.dto.request;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class EmpleadoRequest {
    private Integer idUsuario;
    @NotBlank private String cargo;
    @NotBlank private String tipoDocumento;
    @NotBlank private String nroDocumento;
    @NotBlank private String nombres;
    @NotBlank private String apellidos;
    private String telefono;
    private String email;
    @NotNull private BigDecimal sueldoBase;
    private LocalDate fechaIngreso;
}
