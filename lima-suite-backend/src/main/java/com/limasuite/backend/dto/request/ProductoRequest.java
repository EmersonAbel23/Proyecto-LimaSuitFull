package com.limasuite.backend.dto.request;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class ProductoRequest {
    @NotBlank private String nombre;
    @NotBlank private String categoria;
    @NotBlank private String unidadMedida;
    @NotNull private BigDecimal precioVenta;
    @NotNull private BigDecimal stockActual;
    @NotNull private BigDecimal stockMinimo;
}
