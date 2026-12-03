package com.limasuite.backend.dto.request;
import com.limasuite.backend.enums.TipoMovimientoCaja;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class MovimientoCajaRequest {
    @NotNull private TipoMovimientoCaja tipo;
    @NotNull private BigDecimal monto;
    @NotBlank private String concepto;
}
