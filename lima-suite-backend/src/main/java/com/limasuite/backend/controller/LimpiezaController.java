package com.limasuite.backend.controller;

import com.limasuite.backend.dto.request.LimpiezaRequest;
import com.limasuite.backend.dto.response.ApiResponse;
import com.limasuite.backend.enums.EstadoHabitacion;
import com.limasuite.backend.enums.EstadoReserva;
import com.limasuite.backend.enums.TipoMovimientoStock;
import com.limasuite.backend.modelo.*;
import com.limasuite.backend.repository.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/limpieza")
@RequiredArgsConstructor
public class LimpiezaController {

    private final HabitacionRepository habitacionRepository;
    private final RegistroLimpiezaRepository registroLimpiezaRepository;
    private final EmpleadoRepository empleadoRepository;
    private final ProductoRepository productoRepository;
    private final MovimientoStockRepository movimientoStockRepository;
    private final ReservaHabitacionRepository reservaHabitacionRepository;

    @GetMapping("/pendientes")
    public ResponseEntity<ApiResponse<List<Habitacion>>> listarHabitacionesPorLimpiar() {
        return ResponseEntity.ok(ApiResponse.ok("Habitaciones pendientes de limpieza",
                habitacionRepository.findByEstado(EstadoHabitacion.EN_LIMPIEZA)));
    }

    @GetMapping("/historial")
    public ResponseEntity<ApiResponse<List<RegistroLimpieza>>> historialLimpieza() {
        return ResponseEntity.ok(ApiResponse.ok("Últimos registros de limpieza",
                registroLimpiezaRepository.findTop20ByOrderByFechaHoraDesc()));
    }

    @PostMapping("/registrar")
    @Transactional
    public ResponseEntity<ApiResponse<RegistroLimpieza>> registrarLimpieza(@Valid @RequestBody LimpiezaRequest req, Authentication auth) {
        Habitacion hab = habitacionRepository.findById(req.getIdHabitacion())
                .orElseThrow(() -> new RuntimeException("Habitación no encontrada"));
        Empleado emp = empleadoRepository.findByUsuarioUsername(auth.getName())
                .orElseThrow(() -> new RuntimeException("Empleado no encontrado"));

        if ("BLOQUEADA".equalsIgnoreCase(req.getEstadoResultante())) {
            hab.setEstado(EstadoHabitacion.BLOQUEADA);
            hab.setHabilitada(false);
            hab.setMotivoBloqueo(req.getObservacion() != null ? req.getObservacion() : "Incidencia reportada en limpieza");
        } else {
            boolean tieneReservaPendiente = !reservaHabitacionRepository
                    .findByHabitacionAndReservaEstado(hab.getIdHabitacion(), EstadoReserva.CONFIRMADA, LocalDate.now())
                    .isEmpty();
            hab.setEstado(tieneReservaPendiente ? EstadoHabitacion.RESERVADA : EstadoHabitacion.LIBRE);
            hab.setHabilitada(true);
            hab.setMotivoBloqueo(null);
        }
        habitacionRepository.save(hab);

        RegistroLimpieza registro = registroLimpiezaRepository.save(RegistroLimpieza.builder()
                .habitacion(hab)
                .empleado(emp)
                .fechaHora(LocalDateTime.now())
                .estadoResultante(hab.getEstado().name())
                .observacion(req.getObservacion())
                .build());

        return ResponseEntity.ok(ApiResponse.ok("Estado de habitación actualizado a " + hab.getEstado(), registro));
    }

    @PostMapping("/consumo-insumo")
    @Transactional
    public ResponseEntity<ApiResponse<Producto>> descontarInsumoLimpieza(@RequestBody Map<String, Object> body) {
        Integer idProducto = Integer.valueOf(body.get("idProducto").toString());
        BigDecimal cantidad = new BigDecimal(body.get("cantidad").toString());

        Producto prod = productoRepository.findById(idProducto)
                .orElseThrow(() -> new RuntimeException("Insumo no encontrado"));
        if (prod.getStockActual().compareTo(cantidad) < 0) {
            throw new RuntimeException("Stock insuficiente del insumo: " + prod.getNombre());
        }
        prod.setStockActual(prod.getStockActual().subtract(cantidad));
        productoRepository.save(prod);

        movimientoStockRepository.save(MovimientoStock.builder()
                .producto(prod)
                .tipo(TipoMovimientoStock.SALIDA_LIMPIEZA)
                .cantidad(cantidad)
                .fechaHora(LocalDateTime.now())
                .build());

        return ResponseEntity.ok(ApiResponse.ok("Consumo de insumo descontado del almacén", prod));
    }
}
