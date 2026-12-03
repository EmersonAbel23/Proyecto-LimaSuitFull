package com.limasuite.backend.controller;

import com.limasuite.backend.dto.response.ApiResponse;
import com.limasuite.backend.dto.response.DashboardResponse;
import com.limasuite.backend.enums.EstadoHabitacion;
import com.limasuite.backend.enums.EstadoReserva;
import com.limasuite.backend.repository.*;
import com.limasuite.backend.service.CajaService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Map;

@RestController
@RequestMapping("/api/recepcion/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final HabitacionRepository habitacionRepository;
    private final ReservaRepository reservaRepository;
    private final ProductoRepository productoRepository;
    private final CajaService cajaService;

    @GetMapping
    public ResponseEntity<ApiResponse<DashboardResponse>> obtenerResumen() {
        BigDecimal ingresos = BigDecimal.ZERO;
        BigDecimal egresos = BigDecimal.ZERO;
        try {
            Map<String, Object> arqueo = cajaService.obtenerResumenArqueo();
            ingresos = (BigDecimal) arqueo.get("totalIngresos");
            egresos = (BigDecimal) arqueo.get("totalEgresos");
        } catch (Exception ignored) { }

        long stockBajo = productoRepository.findAll().stream()
                .filter(p -> p.getStockActual().compareTo(p.getStockMinimo()) <= 0).count();

        DashboardResponse dashboard = DashboardResponse.builder()
                .habitacionesLibres(habitacionRepository.countByEstado(EstadoHabitacion.LIBRE))
                .habitacionesOcupadas(habitacionRepository.countByEstado(EstadoHabitacion.OCUPADA))
                .habitacionesLimpieza(habitacionRepository.countByEstado(EstadoHabitacion.EN_LIMPIEZA))
                .habitacionesBloqueadas(habitacionRepository.countByEstado(EstadoHabitacion.BLOQUEADA))
                .reservasPendientes(reservaRepository.countByEstado(EstadoReserva.CONFIRMADA))
                .ingresosTurnoActual(ingresos)
                .egresosTurnoActual(egresos)
                .productosStockBajo(stockBajo)
                .build();

        return ResponseEntity.ok(ApiResponse.ok("Resumen del dashboard obtenido", dashboard));
    }
}
