package com.limasuite.backend.controller;

import com.limasuite.backend.dto.request.*;
import com.limasuite.backend.dto.response.ApiResponse;
import com.limasuite.backend.modelo.PedidoServicio;
import com.limasuite.backend.modelo.Reserva;
import com.limasuite.backend.service.RecepcionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/recepcion")
@RequiredArgsConstructor
public class RecepcionController {

    private final RecepcionService recepcionService;

    @PostMapping("/checkin")
    public ResponseEntity<ApiResponse<Map<String, Object>>> checkIn(@Valid @RequestBody CheckInRequest request, Authentication auth) {
        return ResponseEntity.ok(ApiResponse.ok("Check-in registrado correctamente", recepcionService.realizarCheckIn(request, auth.getName())));
    }

    @PostMapping("/checkout")
    public ResponseEntity<ApiResponse<Map<String, Object>>> checkOut(@Valid @RequestBody CheckOutRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Check-out finalizado correctamente", recepcionService.realizarCheckOut(request)));
    }

    @GetMapping("/reservas")
    public ResponseEntity<ApiResponse<List<Reserva>>> listarReservas() {
        return ResponseEntity.ok(ApiResponse.ok("Lista de reservas", recepcionService.listarReservas()));
    }

    @PostMapping("/reservas")
    public ResponseEntity<ApiResponse<Reserva>> crearReserva(@Valid @RequestBody ReservaRequest request, Authentication auth) {
        return ResponseEntity.ok(ApiResponse.ok("Reserva registrada", recepcionService.crearReserva(request, auth.getName())));
    }

    @PatchMapping("/reservas/{id}/cancelar")
    public ResponseEntity<ApiResponse<Reserva>> cancelarReserva(@PathVariable Integer id) {
        return ResponseEntity.ok(ApiResponse.ok("Reserva cancelada", recepcionService.cancelarReserva(id)));
    }

    @PostMapping("/room-service")
    public ResponseEntity<ApiResponse<PedidoServicio>> registrarPedido(@Valid @RequestBody PedidoServicioRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Pedido de Room Service registrado y stock descontado", recepcionService.registrarPedidoRoomService(request)));
    }

    @GetMapping("/room-service/reserva/{idReserva}")
    public ResponseEntity<ApiResponse<List<PedidoServicio>>> listarPedidosReserva(@PathVariable Integer idReserva) {
        return ResponseEntity.ok(ApiResponse.ok("Consumos de la reserva", recepcionService.listarPedidosPorReserva(idReserva)));
    }
}
