package com.limasuite.backend.dto.request;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class OrdenCompraRequest {
    @NotNull private Integer idProveedor;
    private Integer idCotizacion;
    private LocalDate fechaEntregaEstimada;
    @NotEmpty private List<ItemCompraRequest> items;

    @Data
    public static class ItemCompraRequest {
        @NotNull private Integer idProducto;
        @NotNull private BigDecimal cantidad;
        @NotNull private BigDecimal precioUnitario;
    }
}
