package com.limasuite.backend.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class ConteoDenominacionRequest {
    @NotNull
    @DecimalMin("0.01")
    private BigDecimal denominacion;

    @NotNull
    @Min(0)
    private Integer cantidad;
}
