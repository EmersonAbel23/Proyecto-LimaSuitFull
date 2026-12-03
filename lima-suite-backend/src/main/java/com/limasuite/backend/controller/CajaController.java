package com.limasuite.backend.controller;

import com.limasuite.backend.dto.request.*;
import com.limasuite.backend.dto.response.ApiResponse;
import com.limasuite.backend.modelo.*;
import com.limasuite.backend.service.CajaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/recepcion/caja")
@RequiredArgsConstructor
public class CajaController {

    private final CajaService cajaService;

    @GetMapping("/estado")
    public ResponseEntity<ApiResponse<Map<String, Boolean>>> obtenerEstadoCaja() {
        return ResponseEntity.ok(ApiResponse.ok("Estado de caja", Map.of("abierta", cajaService.hayTurnoAbierto())));
    }

    @GetMapping("/turno-activo")
    public ResponseEntity<ApiResponse<Map<String, Object>>> obtenerTurnoActivo() {
        return ResponseEntity.ok(ApiResponse.ok("Turno de caja activo", mapearTurno(cajaService.obtenerTurnoActivo())));
    }

    @PostMapping("/abrir")
    public ResponseEntity<ApiResponse<Map<String, Object>>> abrirCaja(@Valid @RequestBody AperturaCajaRequest request, Authentication auth) {
        return ResponseEntity.ok(ApiResponse.ok("Caja aperturada exitosamente", mapearTurno(cajaService.abrirCaja(request, auth.getName()))));
    }

    @PostMapping("/cerrar")
    public ResponseEntity<ApiResponse<Map<String, Object>>> cerrarCaja(@Valid @RequestBody CierreCajaRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Cierre de caja realizado", mapearTurno(cajaService.cerrarCaja(request))));
    }

    @PostMapping("/movimientos")
    public ResponseEntity<ApiResponse<Map<String, Object>>> registrarMovimiento(@Valid @RequestBody MovimientoCajaRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Movimiento registrado en caja", mapearMovimiento(cajaService.registrarMovimiento(request))));
    }

    @GetMapping("/movimientos")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listarMovimientos() {
        List<Map<String, Object>> movimientos = cajaService.listarMovimientosTurnoActivo().stream()
                .map(this::mapearMovimiento)
                .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.ok("Movimientos del turno actual", movimientos));
    }

    @GetMapping("/historial-checkouts")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listarHistorialCheckouts() {
        return ResponseEntity.ok(ApiResponse.ok("Historial de check-outs y consumos", cajaService.listarHistorialCheckouts()));
    }

    @GetMapping("/arqueo")
    public ResponseEntity<ApiResponse<Map<String, Object>>> obtenerArqueo() {
        return ResponseEntity.ok(ApiResponse.ok("Resumen de arqueo de caja", cajaService.obtenerResumenArqueo()));
    }

    private Map<String, Object> mapearTurno(CajaTurno turno) {
        Map<String, Object> respuesta = new java.util.HashMap<>();
        respuesta.put("idCajaTurno", turno.getIdCajaTurno());
        respuesta.put("fechaApertura", turno.getFechaApertura());
        respuesta.put("montoApertura", turno.getMontoApertura());
        respuesta.put("fechaCierre", turno.getFechaCierre());
        respuesta.put("montoCierreFisico", turno.getMontoCierreFisico());
        respuesta.put("montoYapeVerificado", turno.getMontoYapeVerificado());
        respuesta.put("diferenciaYape", turno.getDiferenciaYape());
        respuesta.put("observaciones", turno.getObservaciones());
        respuesta.put("empleado", turno.getEmpleado().getNombres() + " " + turno.getEmpleado().getApellidos());
        respuesta.put("cajaGeneral", turno.getCajaGeneral().getNombre());
        return respuesta;
    }

    private Map<String, Object> mapearMovimiento(MovimientoCaja movimiento) {
        Map<String, Object> respuesta = new java.util.HashMap<>();
        respuesta.put("idMovimientoCaja", movimiento.getIdMovimientoCaja());
        respuesta.put("tipo", movimiento.getTipo());
        respuesta.put("monto", movimiento.getMonto());
        respuesta.put("concepto", movimiento.getConcepto());
        respuesta.put("fechaHora", movimiento.getFechaHora());
        return respuesta;
    }
}
