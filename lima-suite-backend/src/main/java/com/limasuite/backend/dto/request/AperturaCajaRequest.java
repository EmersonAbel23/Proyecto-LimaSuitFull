package com.limasuite.backend.dto.request;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class AperturaCajaRequest {
    @NotNull private BigDecimal montoApertura;
    private String observaciones;
}
