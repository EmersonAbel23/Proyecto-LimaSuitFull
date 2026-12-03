package com.limasuite.backend.dto.request;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;
import java.util.List;

@Data
public class CierreCajaRequest {
    @NotNull private BigDecimal montoCierreFisico;
    @NotNull @DecimalMin("0.00") private BigDecimal montoYapeVerificado;
    private List<@Valid ConteoDenominacionRequest> conteoDenominaciones;
    private String observaciones;
}
