package com.limasuite.backend.dto.request;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;
import java.util.List;

@Data
public class PedidoServicioRequest {
    @NotNull private Integer idReserva;
    private String observacion;
    @NotEmpty private List<ItemPedidoRequest> items;

    @Data
    public static class ItemPedidoRequest {
        @NotNull private Integer idProducto;
        @NotNull private BigDecimal cantidad;
    }
}
