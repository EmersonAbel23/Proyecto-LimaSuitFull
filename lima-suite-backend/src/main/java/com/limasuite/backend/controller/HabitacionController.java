package com.limasuite.backend.controller;

import com.limasuite.backend.dto.request.HabitacionRequest;
import com.limasuite.backend.dto.response.ApiResponse;
import com.limasuite.backend.enums.EstadoHabitacion;
import com.limasuite.backend.enums.EstadoReserva;
import com.limasuite.backend.modelo.Habitacion;
import com.limasuite.backend.modelo.ReservaHabitacion;
import com.limasuite.backend.modelo.TipoHabitacion;
import com.limasuite.backend.repository.HabitacionRepository;
import com.limasuite.backend.repository.ReservaHabitacionRepository;
import com.limasuite.backend.repository.TipoHabitacionRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/recepcion/habitaciones")
@RequiredArgsConstructor
public class HabitacionController {

    private final HabitacionRepository habitacionRepository;
    private final ReservaHabitacionRepository reservaHabitacionRepository;
    private final TipoHabitacionRepository tipoHabitacionRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Habitacion>>> listarTodas() {
        return ResponseEntity.ok(ApiResponse.ok("Lista de habitaciones", habitacionRepository.findAll()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Habitacion>> obtenerPorId(@PathVariable Integer id) {
        Habitacion hab = habitacionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Habitación no encontrada"));
        return ResponseEntity.ok(ApiResponse.ok("Habitación encontrada", hab));
    }

    @GetMapping("/{id}/reserva-activa")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<Map<String, Object>>> obtenerReservaActiva(@PathVariable Integer id) {
        ReservaHabitacion reservaHabitacion = reservaHabitacionRepository
                .findByHabitacionAndReservaEstado(id, EstadoReserva.CONFIRMADA, LocalDate.now())
                .stream()
                .findFirst()
                .orElseThrow(() -> new RuntimeException("No hay una reserva confirmada para esta habitación."));

        Map<String, Object> cliente = new HashMap<>();
        cliente.put("idCliente", reservaHabitacion.getReserva().getCliente().getIdCliente());
        cliente.put("tipoDocumento", reservaHabitacion.getReserva().getCliente().getTipoDocumento());
        cliente.put("nroDocumento", reservaHabitacion.getReserva().getCliente().getNroDocumento());
        cliente.put("nombres", reservaHabitacion.getReserva().getCliente().getNombres());
        cliente.put("apellidos", reservaHabitacion.getReserva().getCliente().getApellidos());
        cliente.put("telefono", reservaHabitacion.getReserva().getCliente().getTelefono());
        cliente.put("direccion", reservaHabitacion.getReserva().getCliente().getDireccion());
        cliente.put("razonSocial", reservaHabitacion.getReserva().getCliente().getRazonSocial());
        cliente.put("email", reservaHabitacion.getReserva().getCliente().getEmail());

        Map<String, Object> reserva = new HashMap<>();
        reserva.put("idReserva", reservaHabitacion.getReserva().getIdReserva());
        reserva.put("fechaEntrada", reservaHabitacion.getReserva().getFechaEntrada());
        reserva.put("fechaSalida", reservaHabitacion.getReserva().getFechaSalida());
        reserva.put("nroHuespedes", reservaHabitacion.getReserva().getNroHuespedes());
        reserva.put("cliente", cliente);
        reserva.put("tarifaNoche", reservaHabitacion.getTarifaNoche());
        return ResponseEntity.ok(ApiResponse.ok("Reserva confirmada de la habitación", reserva));
    }

    @GetMapping("/estado/{estado}")
    public ResponseEntity<ApiResponse<List<Habitacion>>> listarPorEstado(@PathVariable EstadoHabitacion estado) {
        return ResponseEntity.ok(ApiResponse.ok("Habitaciones filtradas", habitacionRepository.findByEstado(estado)));
    }

    @GetMapping("/tipos")
    public ResponseEntity<ApiResponse<List<TipoHabitacion>>> listarTipos() {
        return ResponseEntity.ok(ApiResponse.ok("Tipos de habitación", tipoHabitacionRepository.findAll()));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Habitacion>> crear(@Valid @RequestBody HabitacionRequest req) {
        TipoHabitacion tipo = tipoHabitacionRepository.findById(req.getIdTipoHabitacion())
                .orElseThrow(() -> new RuntimeException("Tipo de habitación no encontrado"));
        Habitacion hab = Habitacion.builder()
                .tipoHabitacion(tipo)
                .numero(req.getNumero())
                .piso(req.getPiso())
                .estado(req.getEstado() != null ? req.getEstado() : EstadoHabitacion.LIBRE)
                .habilitada(req.getHabilitada() != null ? req.getHabilitada() : true)
                .motivoBloqueo(req.getMotivoBloqueo())
                .build();
        return ResponseEntity.ok(ApiResponse.ok("Habitación registrada", habitacionRepository.save(hab)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Habitacion>> actualizar(@PathVariable Integer id, @Valid @RequestBody HabitacionRequest req) {
        Habitacion hab = habitacionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Habitación no encontrada"));
        TipoHabitacion tipo = tipoHabitacionRepository.findById(req.getIdTipoHabitacion())
                .orElseThrow(() -> new RuntimeException("Tipo de habitación no encontrado"));

        hab.setTipoHabitacion(tipo);
        hab.setNumero(req.getNumero());
        hab.setPiso(req.getPiso());
        if (req.getEstado() != null) hab.setEstado(req.getEstado());
        if (req.getHabilitada() != null) hab.setHabilitada(req.getHabilitada());
        hab.setMotivoBloqueo(req.getMotivoBloqueo());

        return ResponseEntity.ok(ApiResponse.ok("Habitación actualizada", habitacionRepository.save(hab)));
    }

    @PatchMapping("/{id}/bloquear")
    public ResponseEntity<ApiResponse<Habitacion>> bloquear(@PathVariable Integer id, @RequestBody Map<String, String> body) {
        Habitacion hab = habitacionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Habitación no encontrada"));
        hab.setEstado(EstadoHabitacion.BLOQUEADA);
        hab.setHabilitada(false);
        hab.setMotivoBloqueo(body.getOrDefault("motivo", "Mantenimiento general"));
        return ResponseEntity.ok(ApiResponse.ok("Habitación bloqueada por avería/mantenimiento", habitacionRepository.save(hab)));
    }

    @PatchMapping("/{id}/desbloquear")
    public ResponseEntity<ApiResponse<Habitacion>> desbloquear(@PathVariable Integer id) {
        Habitacion hab = habitacionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Habitación no encontrada"));
        hab.setEstado(EstadoHabitacion.LIBRE);
        hab.setHabilitada(true);
        hab.setMotivoBloqueo(null);
        return ResponseEntity.ok(ApiResponse.ok("Habitación habilitada nuevamente", habitacionRepository.save(hab)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> eliminar(@PathVariable Integer id) {
        habitacionRepository.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Habitación eliminada", null));
    }
}
