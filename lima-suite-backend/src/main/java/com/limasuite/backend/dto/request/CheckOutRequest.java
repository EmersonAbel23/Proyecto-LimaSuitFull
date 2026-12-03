package com.limasuite.backend.dto.request;
import com.limasuite.backend.enums.MetodoPago;
import com.limasuite.backend.enums.TipoComprobante;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class CheckOutRequest {
    @NotNull private Integer idHabitacion;
    private BigDecimal moraAdicional = BigDecimal.ZERO;
    private BigDecimal descuentoAdicional = BigDecimal.ZERO;
    @NotNull private MetodoPago metodoPago;
    private String nroTransaccion;
    private TipoComprobante tipoComprobante = TipoComprobante.BOLETA;
}
