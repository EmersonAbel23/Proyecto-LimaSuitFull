package com.limasuite.backend.controller;

import com.limasuite.backend.dto.request.ClienteRequest;
import com.limasuite.backend.dto.response.ApiResponse;
import com.limasuite.backend.modelo.Cliente;
import com.limasuite.backend.repository.ClienteRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recepcion/clientes")
@RequiredArgsConstructor
public class ClienteController {

    private final ClienteRepository clienteRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Cliente>>> listar(@RequestParam(required = false) String buscar) {
        if (buscar != null && !buscar.isBlank()) {
            return ResponseEntity.ok(ApiResponse.ok("Resultados de búsqueda",
                    clienteRepository.findByNombresContainingIgnoreCaseOrApellidosContainingIgnoreCaseOrNroDocumentoContaining(buscar, buscar, buscar)));
        }
        return ResponseEntity.ok(ApiResponse.ok("Lista de clientes", clienteRepository.findAll()));
    }

    @GetMapping("/documento/{nroDocumento}")
    public ResponseEntity<ApiResponse<Cliente>> buscarPorDocumento(@PathVariable String nroDocumento) {
        Cliente cliente = clienteRepository.findByNroDocumento(nroDocumento)
                .orElseThrow(() -> new RuntimeException("Cliente no encontrado con documento: " + nroDocumento));
        return ResponseEntity.ok(ApiResponse.ok("Cliente encontrado", cliente));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Cliente>> crear(@Valid @RequestBody ClienteRequest req) {
        if (clienteRepository.findByNroDocumento(req.getNroDocumento()).isPresent()) {
            throw new RuntimeException("Ya existe un cliente registrado con el documento " + req.getNroDocumento());
        }
        Cliente cliente = Cliente.builder()
                .tipoDocumento(req.getTipoDocumento()).nroDocumento(req.getNroDocumento())
                .nombres(req.getNombres()).apellidos(req.getApellidos())
                .razonSocial(req.getRazonSocial()).direccion(req.getDireccion())
                .telefono(req.getTelefono()).email(req.getEmail()).build();
        return ResponseEntity.ok(ApiResponse.ok("Cliente registrado", clienteRepository.save(cliente)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Cliente>> actualizar(@PathVariable Integer id, @Valid @RequestBody ClienteRequest req) {
        Cliente cliente = clienteRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Cliente no encontrado"));
        cliente.setTipoDocumento(req.getTipoDocumento());
        cliente.setNroDocumento(req.getNroDocumento());
        cliente.setNombres(req.getNombres());
        cliente.setApellidos(req.getApellidos());
        cliente.setRazonSocial(req.getRazonSocial());
        cliente.setDireccion(req.getDireccion());
        cliente.setTelefono(req.getTelefono());
        cliente.setEmail(req.getEmail());
        return ResponseEntity.ok(ApiResponse.ok("Cliente actualizado", clienteRepository.save(cliente)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> eliminar(@PathVariable Integer id) {
        clienteRepository.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Cliente eliminado", null));
    }
}
