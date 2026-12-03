package com.limasuite.backend.dto.response;
import lombok.*;
import java.math.BigDecimal;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class DashboardResponse {
    private long habitacionesLibres;
    private long habitacionesOcupadas;
    private long habitacionesLimpieza;
    private long habitacionesBloqueadas;
    private long reservasPendientes;
    private BigDecimal ingresosTurnoActual;
    private BigDecimal egresosTurnoActual;
    private long productosStockBajo;
}
