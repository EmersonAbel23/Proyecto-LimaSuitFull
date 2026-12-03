package com.limasuite.backend.controller;

import com.limasuite.backend.dto.request.*;
import com.limasuite.backend.dto.response.ApiResponse;
import com.limasuite.backend.enums.EstadoDocumentoCompra;
import com.limasuite.backend.enums.TipoMovimientoStock;
import com.limasuite.backend.modelo.*;
import com.limasuite.backend.repository.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/recepcion/almacen")
@RequiredArgsConstructor
public class AlmacenController {

    private final ProductoRepository productoRepository;
    private final ProveedorRepository proveedorRepository;
    private final OrdenCompraRepository ordenCompraRepository;
    private final DetalleOrdenCompraRepository detalleOrdenCompraRepository;
    private final MovimientoStockRepository movimientoStockRepository;

    // --- CRUD PRODUCTOS ---
    @GetMapping("/productos")
    public ResponseEntity<ApiResponse<List<Producto>>> listarProductos() {
        return ResponseEntity.ok(ApiResponse.ok("Catálogo de productos e insumos", productoRepository.findAll()));
    }

    @GetMapping("/productos/stock-bajo")
    public ResponseEntity<ApiResponse<List<Producto>>> listarStockBajo() {
        List<Producto> bajos = productoRepository.findAll().stream()
                .filter(p -> p.getStockActual().compareTo(p.getStockMinimo()) <= 0).toList();
        return ResponseEntity.ok(ApiResponse.ok("Productos con stock bajo o agotado", bajos));
    }

    @PostMapping("/productos")
    public ResponseEntity<ApiResponse<Producto>> crearProducto(@Valid @RequestBody ProductoRequest req) {
        Producto p = Producto.builder()
                .nombre(req.getNombre()).categoria(req.getCategoria())
                .unidadMedida(req.getUnidadMedida()).precioVenta(req.getPrecioVenta())
                .stockActual(req.getStockActual()).stockMinimo(req.getStockMinimo()).build();
        return ResponseEntity.ok(ApiResponse.ok("Producto registrado", productoRepository.save(p)));
    }

    @PutMapping("/productos/{id}")
    public ResponseEntity<ApiResponse<Producto>> actualizarProducto(@PathVariable Integer id, @Valid @RequestBody ProductoRequest req) {
        Producto p = productoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Producto no encontrado"));
        p.setNombre(req.getNombre());
        p.setCategoria(req.getCategoria());
        p.setUnidadMedida(req.getUnidadMedida());
        p.setPrecioVenta(req.getPrecioVenta());
        p.setStockActual(req.getStockActual());
        p.setStockMinimo(req.getStockMinimo());
        return ResponseEntity.ok(ApiResponse.ok("Producto actualizado", productoRepository.save(p)));
    }

    @DeleteMapping("/productos/{id}")
    public ResponseEntity<ApiResponse<Void>> eliminarProducto(@PathVariable Integer id) {
        productoRepository.deleteById(id);
        return ResponseEntity.ok(ApiResponse.ok("Producto eliminado", null));
    }

    // --- CRUD PROVEEDORES ---
    @GetMapping("/proveedores")
    public ResponseEntity<ApiResponse<List<Proveedor>>> listarProveedores() {
        return ResponseEntity.ok(ApiResponse.ok("Lista de proveedores", proveedorRepository.findAll()));
    }

    @PostMapping("/proveedores")
    public ResponseEntity<ApiResponse<Proveedor>> crearProveedor(@Valid @RequestBody ProveedorRequest req) {
        Proveedor prov = Proveedor.builder()
                .ruc(req.getRuc()).razonSocial(req.getRazonSocial())
                .telefono(req.getTelefono()).email(req.getEmail()).direccion(req.getDireccion()).build();
        return ResponseEntity.ok(ApiResponse.ok("Proveedor registrado", proveedorRepository.save(prov)));
    }

    // --- ORDENES DE COMPRA Y RECEPCIÓN DE MERCADERÍA ---
    @GetMapping("/ordenes-compra")
    public ResponseEntity<ApiResponse<List<OrdenCompra>>> listarOrdenes() {
        return ResponseEntity.ok(ApiResponse.ok("Órdenes de compra", ordenCompraRepository.findAll()));
    }

    @PostMapping("/ordenes-compra")
    @Transactional
    public ResponseEntity<ApiResponse<OrdenCompra>> crearOrdenCompra(@Valid @RequestBody OrdenCompraRequest req) {
        Proveedor proveedor = proveedorRepository.findById(req.getIdProveedor())
                .orElseThrow(() -> new RuntimeException("Proveedor no encontrado"));

        OrdenCompra orden = ordenCompraRepository.save(OrdenCompra.builder()
                .proveedor(proveedor)
                .fechaEmision(LocalDate.now())
                .fechaEntregaEstimada(req.getFechaEntregaEstimada())
                .estado(EstadoDocumentoCompra.PENDIENTE)
                .build());

        for (OrdenCompraRequest.ItemCompraRequest item : req.getItems()) {
            Producto prod = productoRepository.findById(item.getIdProducto())
                    .orElseThrow(() -> new RuntimeException("Producto no encontrado ID: " + item.getIdProducto()));
            detalleOrdenCompraRepository.save(DetalleOrdenCompra.builder()
                    .id(new DetalleOrdenCompraId(orden.getIdOrdenCompra(), prod.getIdProducto()))
                    .ordenCompra(orden).producto(prod)
                    .cantidad(item.getCantidad()).precioUnitario(item.getPrecioUnitario())
                    .build());
        }
        return ResponseEntity.ok(ApiResponse.ok("Orden de compra emitida", orden));
    }

    @PatchMapping("/ordenes-compra/{id}/recibir")
    @Transactional
    public ResponseEntity<ApiResponse<OrdenCompra>> recibirOrdenCompra(@PathVariable Integer id) {
        OrdenCompra orden = ordenCompraRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Orden de compra no encontrada"));
        if (orden.getEstado() == EstadoDocumentoCompra.RECIBIDA) {
            throw new RuntimeException("Esta orden de compra ya fue recibida anteriormente.");
        }

        List<DetalleOrdenCompra> detalles = detalleOrdenCompraRepository.findByOrdenCompraIdOrdenCompra(id);
        for (DetalleOrdenCompra det : detalles) {
            Producto prod = det.getProducto();
            prod.setStockActual(prod.getStockActual().add(det.getCantidad()));
            productoRepository.save(prod);

            movimientoStockRepository.save(MovimientoStock.builder()
                    .producto(prod).ordenCompra(orden)
                    .tipo(TipoMovimientoStock.ENTRADA)
                    .cantidad(det.getCantidad()).fechaHora(LocalDateTime.now()).build());
        }

        orden.setEstado(EstadoDocumentoCompra.RECIBIDA);
        return ResponseEntity.ok(ApiResponse.ok("Mercadería ingresada y stock actualizado", ordenCompraRepository.save(orden)));
    }
}
