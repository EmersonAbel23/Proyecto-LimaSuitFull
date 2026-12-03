package com.limasuite.backend.dto.request;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Pattern;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class PagoTrabajadorRequest {
    @NotNull private Integer idEmpleado;
    @NotBlank @Pattern(regexp = "\\d{4}-(0[1-9]|1[0-2])") private String periodoMes;
    @DecimalMin("0.00")
    private BigDecimal bonificaciones = BigDecimal.ZERO;
    @DecimalMin("0.00")
    private BigDecimal descuentos = BigDecimal.ZERO;
}
