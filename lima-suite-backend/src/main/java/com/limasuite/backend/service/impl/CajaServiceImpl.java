package com.limasuite.backend.service.impl;

import com.limasuite.backend.dto.request.*;
import com.limasuite.backend.enums.EstadoPago;
import com.limasuite.backend.enums.EstadoPedido;
import com.limasuite.backend.enums.MetodoPago;
import com.limasuite.backend.enums.TipoMovimientoCaja;
import com.limasuite.backend.modelo.*;
import com.limasuite.backend.repository.*;
import com.limasuite.backend.service.CajaService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class CajaServiceImpl implements CajaService {

    private static final List<BigDecimal> DENOMINACIONES_PEN = List.of(
            new BigDecimal("200"), new BigDecimal("100"), new BigDecimal("50"),
            new BigDecimal("20"), new BigDecimal("10"), new BigDecimal("5"),
            new BigDecimal("2"), new BigDecimal("1"), new BigDecimal("0.50"),
            new BigDecimal("0.20"), new BigDecimal("0.10"));

    private final CajaTurnoRepository cajaTurnoRepository;
    private final CajaGeneralRepository cajaGeneralRepository;
    private final MovimientoCajaRepository movimientoCajaRepository;
    private final DetalleArqueoCajaRepository detalleArqueoCajaRepository;
    private final PagoRepository pagoRepository;
    private final EmpleadoRepository empleadoRepository;
    private final ReservaHabitacionRepository reservaHabitacionRepository;
    private final PedidoServicioRepository pedidoServicioRepository;
    private final DetallePedidoRepository detallePedidoRepository;

    @Override
    @Transactional
    public CajaTurno abrirCaja(AperturaCajaRequest request, String username) {
        if (cajaTurnoRepository.findFirstByFechaCierreIsNullOrderByFechaAperturaDesc().isPresent()) {
            throw new RuntimeException("Ya existe una caja de turno abierta actualmente.");
        }

        Empleado empleado = empleadoRepository.findByUsuarioUsername(username)
                .orElseThrow(() -> new RuntimeException("El usuario autenticado no tiene perfil de empleado asociado."));

        CajaGeneral cajaGeneral = cajaGeneralRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new RuntimeException("No existe una Caja General configurada."));

        CajaTurno turno = CajaTurno.builder()
                .empleado(empleado)
                .cajaGeneral(cajaGeneral)
                .fechaApertura(LocalDateTime.now())
                .montoApertura(request.getMontoApertura())
                .observaciones(request.getObservaciones())
                .build();

        return cajaTurnoRepository.save(turno);
    }

    @Override
    @Transactional
    public CajaTurno cerrarCaja(CierreCajaRequest request) {
        CajaTurno turno = obtenerTurnoActivo();
        Map<String, Object> arqueo = obtenerResumenArqueo();
        BigDecimal efectivoEsperado = (BigDecimal) arqueo.get("efectivoEsperado");
        BigDecimal yapeRegistrado = (BigDecimal) arqueo.get("ingresosYape");
        BigDecimal montoCierreFisico = calcularMontoCierre(request);
        BigDecimal diferencia = montoCierreFisico.subtract(efectivoEsperado);
        BigDecimal diferenciaYape = request.getMontoYapeVerificado().subtract(yapeRegistrado);

        turno.setFechaCierre(LocalDateTime.now());
        turno.setMontoCierreFisico(montoCierreFisico);
        turno.setMontoYapeVerificado(request.getMontoYapeVerificado());
        turno.setDiferenciaYape(diferenciaYape);
        String detalleDiferencia = "Dif. efectivo: S/ " + diferencia.toPlainString()
                + "; Dif. Yape: S/ " + diferenciaYape.toPlainString();
        String observaciones = request.getObservaciones() == null ? "" : request.getObservaciones().trim();
        if (observaciones.isEmpty()) {
            turno.setObservaciones(detalleDiferencia);
        } else {
            String separador = " | ";
            int maxObservaciones = 255 - separador.length() - detalleDiferencia.length();
            String observacionesLimitadas = observaciones.substring(0, Math.min(observaciones.length(), maxObservaciones)).trim();
            turno.setObservaciones(observacionesLimitadas + separador + detalleDiferencia);
        }

        if (request.getConteoDenominaciones() != null) {
            detalleArqueoCajaRepository.saveAll(request.getConteoDenominaciones().stream()
                    .filter(conteo -> conteo.getCantidad() > 0)
                    .map(conteo -> DetalleArqueoCaja.builder()
                            .cajaTurno(turno)
                            .denominacion(conteo.getDenominacion())
                            .cantidad(conteo.getCantidad())
                            .subtotal(conteo.getDenominacion().multiply(BigDecimal.valueOf(conteo.getCantidad())))
                            .build())
                    .toList());
        }

        // Sincronizar efectivo contado con Caja General (PCV-05)
        CajaGeneral cajaGeneral = turno.getCajaGeneral();
        cajaGeneral.setSaldoActual(cajaGeneral.getSaldoActual().add(montoCierreFisico));
        cajaGeneralRepository.save(cajaGeneral);

        return cajaTurnoRepository.save(turno);
    }

    private BigDecimal calcularMontoCierre(CierreCajaRequest request) {
        List<ConteoDenominacionRequest> conteos = request.getConteoDenominaciones();
        if (conteos == null) return request.getMontoCierreFisico();

        BigDecimal total = BigDecimal.ZERO;
        Set<BigDecimal> denominacionesContadas = new HashSet<>();
        for (ConteoDenominacionRequest conteo : conteos) {
            BigDecimal denominacion = conteo.getDenominacion().stripTrailingZeros();
            boolean denominacionValida = DENOMINACIONES_PEN.stream()
                    .anyMatch(permitida -> permitida.compareTo(denominacion) == 0);
            if (!denominacionValida || !denominacionesContadas.add(denominacion)) {
                throw new IllegalArgumentException("La denominación del arqueo no es válida o está repetida.");
            }
            total = total.add(conteo.getDenominacion().multiply(BigDecimal.valueOf(conteo.getCantidad())));
        }

        if (denominacionesContadas.size() != DENOMINACIONES_PEN.size()) {
            throw new IllegalArgumentException("El arqueo debe incluir todas las denominaciones de efectivo.");
        }
        if (request.getMontoCierreFisico().compareTo(total) != 0) {
            throw new IllegalArgumentException("El total contado no coincide con el detalle de denominaciones.");
        }
        return total;
    }

    @Override
    public CajaTurno obtenerTurnoActivo() {
        return cajaTurnoRepository.findFirstByFechaCierreIsNullOrderByFechaAperturaDesc()
                .orElseThrow(() -> new RuntimeException("No hay una caja de turno abierta. Debe aperturar caja primero."));
    }

    @Override
    public boolean hayTurnoAbierto() {
        return cajaTurnoRepository.findFirstByFechaCierreIsNullOrderByFechaAperturaDesc().isPresent();
    }

    @Override
    @Transactional
    public MovimientoCaja registrarMovimiento(MovimientoCajaRequest request) {
        CajaTurno turno = obtenerTurnoActivo();
        MovimientoCaja mov = MovimientoCaja.builder()
                .cajaTurno(turno)
                .tipo(request.getTipo())
                .monto(request.getMonto())
                .concepto(request.getConcepto())
                .fechaHora(LocalDateTime.now())
                .build();
        return movimientoCajaRepository.save(mov);
    }

    @Override
    public List<MovimientoCaja> listarMovimientosTurnoActivo() {
        CajaTurno turno = obtenerTurnoActivo();
        return movimientoCajaRepository.findByCajaTurnoIdCajaTurnoOrderByFechaHoraDesc(turno.getIdCajaTurno());
    }

    @Override
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listarHistorialCheckouts() {
        List<Map<String, Object>> historial = new java.util.ArrayList<>();

        for (ReservaHabitacion estadia : reservaHabitacionRepository.findByCheckoutRealIsNotNullOrderByCheckoutRealDesc()) {
            Reserva reserva = estadia.getReserva();
            Cliente cliente = reserva.getCliente();
            List<Map<String, Object>> productos = new java.util.ArrayList<>();
            BigDecimal totalConsumos = BigDecimal.ZERO;

            for (PedidoServicio pedido : pedidoServicioRepository.findByReservaIdReservaOrderByFechaHoraDesc(reserva.getIdReserva())) {
                if (pedido.getEstado() == EstadoPedido.CANCELADO) continue;

                for (DetallePedido detalle : detallePedidoRepository.findByPedidoIdPedido(pedido.getIdPedido())) {
                    BigDecimal subtotal = detalle.getPrecioUnitario().multiply(detalle.getCantidad());
                    totalConsumos = totalConsumos.add(subtotal);

                    Map<String, Object> producto = new HashMap<>();
                    producto.put("idPedido", pedido.getIdPedido());
                    producto.put("fechaHora", pedido.getFechaHora());
                    producto.put("nombre", detalle.getProducto().getNombre());
                    producto.put("unidadMedida", detalle.getProducto().getUnidadMedida());
                    producto.put("cantidad", detalle.getCantidad());
                    producto.put("precioUnitario", detalle.getPrecioUnitario());
                    producto.put("subtotal", subtotal);
                    productos.add(producto);
                }
            }

            List<Map<String, Object>> pagos = new java.util.ArrayList<>();
            BigDecimal totalPagado = BigDecimal.ZERO;
            BigDecimal cobradoEnCheckout = BigDecimal.ZERO;
            for (Pago pago : pagoRepository.findByReservaIdReserva(reserva.getIdReserva())) {
                if (pago.getEstado() != EstadoPago.PAGADO) continue;
                totalPagado = totalPagado.add(pago.getMonto());
                if (pago.getFechaHora().equals(estadia.getCheckoutReal())) {
                    cobradoEnCheckout = cobradoEnCheckout.add(pago.getMonto());
                }

                Map<String, Object> pagoDetalle = new HashMap<>();
                pagoDetalle.put("fechaHora", pago.getFechaHora());
                pagoDetalle.put("monto", pago.getMonto());
                pagoDetalle.put("metodoPago", pago.getMetodoPago());
                pagos.add(pagoDetalle);
            }

            Map<String, Object> checkout = new HashMap<>();
            checkout.put("idReserva", reserva.getIdReserva());
            checkout.put("habitacion", estadia.getHabitacion().getNumero());
            checkout.put("huesped", cliente.getNombres() + " " + cliente.getApellidos());
            checkout.put("documento", cliente.getNroDocumento());
            checkout.put("fechaEntrada", reserva.getFechaEntrada());
            checkout.put("fechaSalida", reserva.getFechaSalida());
            checkout.put("checkinReal", estadia.getCheckinReal());
            checkout.put("checkoutReal", estadia.getCheckoutReal());
            checkout.put("productos", productos);
            checkout.put("totalConsumos", totalConsumos);
            checkout.put("pagos", pagos);
            checkout.put("totalPagado", totalPagado);
            checkout.put("cobradoEnCheckout", cobradoEnCheckout);
            historial.add(checkout);
        }

        return historial;
    }

    @Override
    public Map<String, Object> obtenerResumenArqueo() {
        CajaTurno turno = obtenerTurnoActivo();
        List<MovimientoCaja> movimientos = movimientoCajaRepository.findByCajaTurnoIdCajaTurnoOrderByFechaHoraDesc(turno.getIdCajaTurno());
        List<Pago> pagos = pagoRepository.findByCajaTurnoIdCajaTurno(turno.getIdCajaTurno()).stream()
                .filter(p -> p.getEstado() == EstadoPago.PAGADO)
                .toList();

        BigDecimal totalIngresos = movimientos.stream()
                .filter(m -> m.getTipo() == TipoMovimientoCaja.INGRESO)
                .map(MovimientoCaja::getMonto).reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalEgresos = movimientos.stream()
                .filter(m -> m.getTipo() == TipoMovimientoCaja.EGRESO)
                .map(MovimientoCaja::getMonto).reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal ingresosEfectivo = sumarPagosPorMetodo(pagos, MetodoPago.EFECTIVO);
        BigDecimal ingresosYape = sumarPagosPorMetodo(pagos, MetodoPago.YAPE);
        BigDecimal ingresosTransferencia = sumarPagosPorMetodo(pagos, MetodoPago.TRANSFERENCIA);
        BigDecimal ingresosTarjeta = sumarPagosPorMetodo(pagos, MetodoPago.TARJETA);

        BigDecimal efectivoEsperado = turno.getMontoApertura()
                .add(ingresosEfectivo)
                .add(totalIngresos)
                .subtract(totalEgresos);

        Map<String, Object> resumen = new HashMap<>();
        resumen.put("idCajaTurno", turno.getIdCajaTurno());
        resumen.put("fechaApertura", turno.getFechaApertura());
        resumen.put("montoApertura", turno.getMontoApertura());
        resumen.put("totalIngresos", totalIngresos);
        resumen.put("totalEgresos", totalEgresos);
        resumen.put("ingresosEfectivo", ingresosEfectivo);
        resumen.put("ingresosYape", ingresosYape);
        resumen.put("ingresosTransferencia", ingresosTransferencia);
        resumen.put("ingresosTarjeta", ingresosTarjeta);
        resumen.put("efectivoEsperado", efectivoEsperado);
        return resumen;
    }

    private BigDecimal sumarPagosPorMetodo(List<Pago> pagos, MetodoPago metodoPago) {
        return pagos.stream()
                .filter(p -> p.getMetodoPago() == metodoPago)
                .map(Pago::getMonto)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    @Override
    public CajaGeneral obtenerCajaGeneral() {
        return cajaGeneralRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new RuntimeException("Caja general no encontrada."));
    }
}
