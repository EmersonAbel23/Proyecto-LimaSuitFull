package com.limasuite.backend.dto.request;
import com.limasuite.backend.enums.MetodoPago;
import com.limasuite.backend.enums.TipoComprobante;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class CheckInRequest {
    @NotNull private Integer idHabitacion;
    private Integer idReserva;
    // Datos del huésped (se busca por nroDocumento o se crea automáticamente)
    @NotBlank private String tipoDocumento;
    @NotBlank private String nroDocumento;
    @NotBlank private String nombres;
    @NotBlank private String apellidos;
    private String razonSocial;
    private String direccion;
    private String telefono;
    private String email;

    @NotNull private Integer nroHuespedes;
    @Min(1) @Max(10) private Integer cantidadTurnos = 1; // 1 turno = 8 horas
    private BigDecimal descuento = BigDecimal.ZERO;
    @NotNull private MetodoPago metodoPago;
    private Boolean pagadoAlIngresar = true;
    private String nroTransaccion;
    private TipoComprobante tipoComprobante = TipoComprobante.BOLETA;
}
