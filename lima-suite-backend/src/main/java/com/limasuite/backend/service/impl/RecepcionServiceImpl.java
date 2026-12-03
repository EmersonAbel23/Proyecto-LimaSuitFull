package com.limasuite.backend.service.impl;

import com.limasuite.backend.dto.request.*;
import com.limasuite.backend.enums.*;
import com.limasuite.backend.modelo.*;
import com.limasuite.backend.repository.*;
import com.limasuite.backend.service.CajaService;
import com.limasuite.backend.service.RecepcionService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class RecepcionServiceImpl implements RecepcionService {

    private final HabitacionRepository habitacionRepository;
    private final ClienteRepository clienteRepository;
    private final EmpleadoRepository empleadoRepository;
    private final ReservaRepository reservaRepository;
    private final ReservaHabitacionRepository reservaHabitacionRepository;
    private final PagoRepository pagoRepository;
    private final ComprobanteRepository comprobanteRepository;
    private final MovimientoCajaRepository movimientoCajaRepository;
    private final ProductoRepository productoRepository;
    private final PedidoServicioRepository pedidoServicioRepository;
    private final DetallePedidoRepository detallePedidoRepository;
    private final MovimientoStockRepository movimientoStockRepository;
    private final CajaService cajaService;

    @Override
    @Transactional
    public Map<String, Object> realizarCheckIn(CheckInRequest request, String username) {
        if (request.getMetodoPago() != MetodoPago.EFECTIVO && request.getMetodoPago() != MetodoPago.YAPE) {
            throw new IllegalArgumentException("En el check-in solo se acepta efectivo o Yape.");
        }
        if (request.getTipoComprobante() == TipoComprobante.FACTURA) {
            throw new IllegalArgumentException("No se emiten facturas durante el check-in.");
        }

        CajaTurno cajaTurno = cajaService.obtenerTurnoActivo();

        Habitacion habitacion = habitacionRepository.findById(request.getIdHabitacion())
                .orElseThrow(() -> new RuntimeException("Habitación no encontrada."));

        LocalDateTime ahora = LocalDateTime.now();
        LocalDate hoy = ahora.toLocalDate();
        if (habitacion.getEstado() != EstadoHabitacion.LIBRE && habitacion.getEstado() != EstadoHabitacion.RESERVADA) {
            throw new RuntimeException("La habitación " + habitacion.getNumero() + " no está disponible (Estado: " + habitacion.getEstado() + ").");
        }

        ReservaHabitacion reservaFuturaHabitacion = null;
        if (request.getIdReserva() == null) {
            ReservaHabitacion siguienteReservaHabitacion = reservaHabitacionRepository
                    .findByHabitacionAndReservaEstado(habitacion.getIdHabitacion(), EstadoReserva.CONFIRMADA, hoy)
                    .stream()
                    .findFirst()
                    .orElse(null);

            if (siguienteReservaHabitacion != null
                    && !siguienteReservaHabitacion.getReserva().getFechaEntrada().isAfter(hoy)) {
                throw new RuntimeException("Esta habitación tiene una reserva vigente y solo puede recibir al huésped de esa reserva.");
            }
            if (siguienteReservaHabitacion != null) {
                reservaFuturaHabitacion = siguienteReservaHabitacion;
            }
            if (habitacion.getEstado() == EstadoHabitacion.RESERVADA && reservaFuturaHabitacion == null) {
                throw new RuntimeException("Esta habitación está reservada y solo puede recibir al huésped de esa reserva.");
            }
            if (reservaFuturaHabitacion != null) {
                int maxTurnos = Math.min(10, (int) (ChronoUnit.HOURS.between(
                        ahora, reservaFuturaHabitacion.getReserva().getFechaEntrada().atStartOfDay()) / 8));
                int turnosSolicitados = request.getCantidadTurnos() != null ? request.getCantidadTurnos() : 1;
                if (maxTurnos < 1) {
                    throw new RuntimeException("No queda tiempo para completar un turno de 8 horas antes de la reserva.");
                }
                if (turnosSolicitados < 1 || turnosSolicitados > maxTurnos) {
                    throw new RuntimeException("La estadía debe terminar antes de la reserva. El máximo disponible es " + maxTurnos + " turnos.");
                }
            }
        }

        Reserva reserva;
        Cliente cliente;
        ReservaHabitacion rh;
        int turnos;

        if (request.getIdReserva() != null) {
            reserva = reservaRepository.findById(request.getIdReserva())
                    .orElseThrow(() -> new RuntimeException("Reserva no encontrada."));
            if (reserva.getEstado() != EstadoReserva.CONFIRMADA) {
                throw new RuntimeException("La reserva ya no está disponible para check-in.");
            }
            if (ahora.toLocalDate().isBefore(reserva.getFechaEntrada())) {
                throw new RuntimeException("El check-in estará disponible desde " + reserva.getFechaEntrada() + ".");
            }
            if (!ahora.toLocalDate().isBefore(reserva.getFechaSalida())) {
                throw new RuntimeException("El periodo de la reserva ya finalizó.");
            }

            rh = reservaHabitacionRepository.findById(
                            new ReservaHabitacionId(reserva.getIdReserva(), habitacion.getIdHabitacion()))
                    .orElseThrow(() -> new RuntimeException("La reserva no pertenece a esta habitación."));
            if (rh.getCheckinReal() != null || rh.getCheckoutReal() != null) {
                throw new RuntimeException("La reserva ya tiene un check-in o check-out registrado.");
            }

            cliente = reserva.getCliente();
            turnos = Math.toIntExact(ChronoUnit.DAYS.between(reserva.getFechaEntrada(), reserva.getFechaSalida()));
            reserva.setEstado(EstadoReserva.EN_CURSO);
            reservaRepository.save(reserva);
            rh.setCheckinReal(ahora);
            reservaHabitacionRepository.save(rh);
        } else {
            Empleado empleado = empleadoRepository.findByUsuarioUsername(username)
                    .orElseThrow(() -> new RuntimeException("Empleado no encontrado para el usuario: " + username));

            cliente = clienteRepository.findByNroDocumento(request.getNroDocumento())
                    .map(c -> {
                        c.setNombres(request.getNombres());
                        c.setApellidos(request.getApellidos());
                        c.setRazonSocial(request.getRazonSocial());
                        c.setDireccion(request.getDireccion());
                        c.setTelefono(request.getTelefono());
                        c.setEmail(request.getEmail());
                        return clienteRepository.save(c);
                    })
                    .orElseGet(() -> clienteRepository.save(Cliente.builder()
                            .tipoDocumento(request.getTipoDocumento())
                            .nroDocumento(request.getNroDocumento())
                            .nombres(request.getNombres())
                            .apellidos(request.getApellidos())
                            .razonSocial(request.getRazonSocial())
                            .direccion(request.getDireccion())
                            .telefono(request.getTelefono())
                            .email(request.getEmail())
                            .build()));

            turnos = (request.getCantidadTurnos() != null && request.getCantidadTurnos() > 0)
                    ? request.getCantidadTurnos()
                    : 1;
            reserva = reservaRepository.save(Reserva.builder()
                    .cliente(cliente)
                    .empleado(empleado)
                    .fechaRegistro(ahora)
                    .fechaEntrada(hoy)
                    .fechaSalida(reservaFuturaHabitacion != null
                            ? reservaFuturaHabitacion.getReserva().getFechaEntrada()
                            : hoy.plusDays(1))
                    .nroHuespedes(request.getNroHuespedes())
                    .estado(EstadoReserva.EN_CURSO)
                    .build());

            rh = reservaHabitacionRepository.save(ReservaHabitacion.builder()
                    .id(new ReservaHabitacionId(reserva.getIdReserva(), habitacion.getIdHabitacion()))
                    .reserva(reserva)
                    .habitacion(habitacion)
                    .tarifaNoche(habitacion.getTipoHabitacion().getTarifaBase())
                    .checkinReal(ahora)
                    .build());
        }

        BigDecimal tarifaBase = rh.getTarifaNoche();
        BigDecimal totalHospedaje = tarifaBase.multiply(BigDecimal.valueOf(turnos))
                .subtract(request.getDescuento() != null ? request.getDescuento() : BigDecimal.ZERO);
        if (totalHospedaje.compareTo(BigDecimal.ZERO) < 0) totalHospedaje = BigDecimal.ZERO;

        habitacion.setEstado(EstadoHabitacion.OCUPADA);
        habitacionRepository.save(habitacion);

        Map<String, Object> respuesta = new HashMap<>();
        Map<String, Object> reservaRespuesta = new HashMap<>();
        reservaRespuesta.put("idReserva", reserva.getIdReserva());
        reservaRespuesta.put("fechaEntrada", reserva.getFechaEntrada());
        reservaRespuesta.put("fechaSalida", reserva.getFechaSalida());
        reservaRespuesta.put("nroHuespedes", reserva.getNroHuespedes());
        reservaRespuesta.put("estado", reserva.getEstado());
        respuesta.put("reserva", reservaRespuesta);

        Map<String, Object> habitacionRespuesta = new HashMap<>();
        habitacionRespuesta.put("idHabitacion", habitacion.getIdHabitacion());
        habitacionRespuesta.put("numero", habitacion.getNumero());
        respuesta.put("habitacion", habitacionRespuesta);
        respuesta.put("salidaEstimada", request.getIdReserva() != null
                ? reserva.getFechaSalida().atStartOfDay()
                : ahora.plusHours(8L * turnos));

        if (Boolean.TRUE.equals(request.getPagadoAlIngresar()) && totalHospedaje.compareTo(BigDecimal.ZERO) > 0) {
            Pago pago = pagoRepository.save(Pago.builder()
                    .reserva(reserva)
                    .cajaTurno(cajaTurno)
                    .monto(totalHospedaje)
                    .metodoPago(request.getMetodoPago())
                    .estado(EstadoPago.PAGADO)
                    .fechaHora(ahora)
                    .nroTransaccion(request.getNroTransaccion())
                    .build());

            movimientoCajaRepository.save(MovimientoCaja.builder()
                    .cajaTurno(cajaTurno)
                    .tipo(TipoMovimientoCaja.INGRESO)
                    .monto(totalHospedaje)
                    .concepto("Hospedaje Hab. " + habitacion.getNumero() + " - " + cliente.getNombres() + " " + cliente.getApellidos())
                    .fechaHora(ahora)
                    .build());

            Comprobante comprobante = emitirComprobante(pago, request.getTipoComprobante());
            respuesta.put("pago", crearPagoRespuesta(pago, reserva, cliente));
            respuesta.put("comprobante", crearComprobanteRespuesta(comprobante, pago, reserva, cliente));
        }

        return respuesta;
    }

    private Map<String, Object> crearPagoRespuesta(Pago pago, Reserva reserva, Cliente cliente) {
        Map<String, Object> clienteRespuesta = new HashMap<>();
        clienteRespuesta.put("nombres", cliente.getNombres());
        clienteRespuesta.put("apellidos", cliente.getApellidos());
        clienteRespuesta.put("nroDocumento", cliente.getNroDocumento());

        Map<String, Object> reservaRespuesta = new HashMap<>();
        reservaRespuesta.put("idReserva", reserva.getIdReserva());
        reservaRespuesta.put("cliente", clienteRespuesta);

        Map<String, Object> pagoRespuesta = new HashMap<>();
        pagoRespuesta.put("idPago", pago.getIdPago());
        pagoRespuesta.put("monto", pago.getMonto());
        pagoRespuesta.put("metodoPago", pago.getMetodoPago());
        pagoRespuesta.put("reserva", reservaRespuesta);
        return pagoRespuesta;
    }

    private Map<String, Object> crearComprobanteRespuesta(Comprobante comprobante, Pago pago, Reserva reserva, Cliente cliente) {
        Map<String, Object> comprobanteRespuesta = new HashMap<>();
        comprobanteRespuesta.put("idComprobante", comprobante.getIdComprobante());
        comprobanteRespuesta.put("tipo", comprobante.getTipo());
        comprobanteRespuesta.put("serie", comprobante.getSerie());
        comprobanteRespuesta.put("numero", comprobante.getNumero());
        comprobanteRespuesta.put("fechaEmision", comprobante.getFechaEmision());
        comprobanteRespuesta.put("pago", crearPagoRespuesta(pago, reserva, cliente));
        return comprobanteRespuesta;
    }

    @Override
    @Transactional
    public Map<String, Object> realizarCheckOut(CheckOutRequest request) {
        CajaTurno cajaTurno = cajaService.obtenerTurnoActivo();

        Habitacion habitacion = habitacionRepository.findById(request.getIdHabitacion())
                .orElseThrow(() -> new RuntimeException("Habitación no encontrada."));

        if (habitacion.getEstado() != EstadoHabitacion.OCUPADA) {
            throw new RuntimeException("La habitación " + habitacion.getNumero() + " no se encuentra ocupada.");
        }

        ReservaHabitacion rh = reservaHabitacionRepository
                .findFirstByHabitacionIdHabitacionAndCheckinRealIsNotNullAndCheckoutRealIsNullOrderByCheckinRealDesc(
                        habitacion.getIdHabitacion())
                .orElseThrow(() -> new RuntimeException("No se encontró un check-in activo para la habitación " + habitacion.getNumero()));

        Reserva reserva = rh.getReserva();
        LocalDateTime ahora = LocalDateTime.now();

        // Calcular consumos de Room Service
        List<PedidoServicio> pedidos = pedidoServicioRepository.findByReservaIdReservaOrderByFechaHoraDesc(reserva.getIdReserva());
        BigDecimal totalConsumos = BigDecimal.ZERO;
        for (PedidoServicio p : pedidos) {
            if (p.getEstado() != EstadoPedido.CANCELADO) {
                List<DetallePedido> detalles = detallePedidoRepository.findByPedidoIdPedido(p.getIdPedido());
                for (DetallePedido d : detalles) {
                    totalConsumos = totalConsumos.add(d.getPrecioUnitario().multiply(d.getCantidad()));
                }
            }
        }

        // Calcular lo ya pagado en esta reserva
        BigDecimal yaPagado = pagoRepository.findByReservaIdReserva(reserva.getIdReserva()).stream()
                .filter(p -> p.getEstado() == EstadoPago.PAGADO)
                .map(Pago::getMonto).reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal mora = request.getMoraAdicional() != null ? request.getMoraAdicional() : BigDecimal.ZERO;
        BigDecimal desc = request.getDescuentoAdicional() != null ? request.getDescuentoAdicional() : BigDecimal.ZERO;

        BigDecimal totalGeneral = rh.getTarifaNoche().add(totalConsumos).add(mora).subtract(desc);
        BigDecimal saldoPendiente = totalGeneral.subtract(yaPagado);
        if (saldoPendiente.compareTo(BigDecimal.ZERO) < 0) saldoPendiente = BigDecimal.ZERO;

        rh.setCheckoutReal(ahora);
        reservaHabitacionRepository.save(rh);

        reserva.setEstado(EstadoReserva.FINALIZADA);
        reservaRepository.save(reserva);

        // Cambiar habitación a EN_LIMPIEZA automáticamente (RF12 / RA-E02)
        habitacion.setEstado(EstadoHabitacion.EN_LIMPIEZA);
        habitacionRepository.save(habitacion);

        Map<String, Object> respuesta = new HashMap<>();
        Map<String, Object> reservaRespuesta = new HashMap<>();
        reservaRespuesta.put("idReserva", reserva.getIdReserva());
        reservaRespuesta.put("fechaEntrada", reserva.getFechaEntrada());
        reservaRespuesta.put("fechaSalida", reserva.getFechaSalida());
        reservaRespuesta.put("nroHuespedes", reserva.getNroHuespedes());
        reservaRespuesta.put("estado", reserva.getEstado());
        respuesta.put("reserva", reservaRespuesta);

        Map<String, Object> habitacionRespuesta = new HashMap<>();
        habitacionRespuesta.put("idHabitacion", habitacion.getIdHabitacion());
        habitacionRespuesta.put("numero", habitacion.getNumero());
        respuesta.put("habitacion", habitacionRespuesta);
        respuesta.put("totalGeneral", totalGeneral);
        respuesta.put("saldoCobradoEnSalida", saldoPendiente);
        respuesta.put("estadoHabitacion", habitacion.getEstado());

        if (saldoPendiente.compareTo(BigDecimal.ZERO) > 0) {
            Pago pagoSalida = pagoRepository.save(Pago.builder()
                    .reserva(reserva)
                    .cajaTurno(cajaTurno)
                    .monto(saldoPendiente)
                    .metodoPago(request.getMetodoPago())
                    .estado(EstadoPago.PAGADO)
                    .fechaHora(ahora)
                    .nroTransaccion(request.getNroTransaccion())
                    .build());

            movimientoCajaRepository.save(MovimientoCaja.builder()
                    .cajaTurno(cajaTurno)
                    .tipo(TipoMovimientoCaja.INGRESO)
                    .monto(saldoPendiente)
                    .concepto("Liquidación Check-out Hab. " + habitacion.getNumero())
                    .fechaHora(ahora)
                    .build());

            Comprobante comprobante = emitirComprobante(pagoSalida, request.getTipoComprobante());
            Cliente cliente = reserva.getCliente();
            respuesta.put("pagoSalida", crearPagoRespuesta(pagoSalida, reserva, cliente));
            respuesta.put("comprobante", crearComprobanteRespuesta(comprobante, pagoSalida, reserva, cliente));
        }

        return respuesta;
    }

    @Override
    @Transactional
    public Reserva crearReserva(ReservaRequest request, String username) {
        Cliente cliente = clienteRepository.findById(request.getIdCliente())
                .orElseThrow(() -> new RuntimeException("Cliente no encontrado."));
        Habitacion habitacion = habitacionRepository.findById(request.getIdHabitacion())
                .orElseThrow(() -> new RuntimeException("Habitación no encontrada."));
        if (Boolean.FALSE.equals(habitacion.getHabilitada())) {
            throw new RuntimeException("La habitación no está habilitada para reservas.");
        }
        if (habitacion.getEstado() != EstadoHabitacion.LIBRE) {
            throw new RuntimeException("La habitación no está libre para reservar.");
        }
        if (!request.getFechaSalida().isAfter(request.getFechaEntrada())) {
            throw new RuntimeException("La fecha de salida debe ser posterior a la fecha de ingreso.");
        }
        if (request.getFechaEntrada().isBefore(LocalDate.now())) {
            throw new RuntimeException("La fecha de ingreso no puede ser anterior a hoy.");
        }
        if (request.getNroHuespedes() < 1
                || request.getNroHuespedes() > habitacion.getTipoHabitacion().getCapacidadMax()) {
            throw new RuntimeException("La cantidad de huéspedes supera la capacidad de la habitación.");
        }
        Empleado empleado = empleadoRepository.findByUsuarioUsername(username)
                .orElseThrow(() -> new RuntimeException("Empleado no encontrado."));

        Reserva reserva = reservaRepository.save(Reserva.builder()
                .cliente(cliente)
                .empleado(empleado)
                .fechaRegistro(LocalDateTime.now())
                .fechaEntrada(request.getFechaEntrada())
                .fechaSalida(request.getFechaSalida())
                .horaLlegadaEstimada(request.getHoraLlegadaEstimada())
                .nroHuespedes(request.getNroHuespedes())
                .estado(EstadoReserva.CONFIRMADA)
                .build());

        reservaHabitacionRepository.save(ReservaHabitacion.builder()
                .id(new ReservaHabitacionId(reserva.getIdReserva(), habitacion.getIdHabitacion()))
                .reserva(reserva)
                .habitacion(habitacion)
                .tarifaNoche(habitacion.getTipoHabitacion().getTarifaBase())
                .build());

        habitacion.setEstado(EstadoHabitacion.RESERVADA);
        habitacionRepository.save(habitacion);

        return reserva;
    }

    @Override
    public List<Reserva> listarReservas() {
        return reservaRepository.findAll();
    }

    @Override
    @Transactional
    public Reserva cancelarReserva(Integer idReserva) {
        Reserva reserva = reservaRepository.findById(idReserva)
                .orElseThrow(() -> new RuntimeException("Reserva no encontrada."));
        reserva.setEstado(EstadoReserva.CANCELADA);

        List<ReservaHabitacion> rhs = reservaHabitacionRepository.findByReservaIdReserva(idReserva);
        for (ReservaHabitacion rh : rhs) {
            Habitacion hab = rh.getHabitacion();
            if (hab.getEstado() == EstadoHabitacion.RESERVADA) {
                hab.setEstado(EstadoHabitacion.LIBRE);
                habitacionRepository.save(hab);
            }
        }
        return reservaRepository.save(reserva);
    }

    @Override
    @Transactional
    public PedidoServicio registrarPedidoRoomService(PedidoServicioRequest request) {
        Reserva reserva = reservaRepository.findById(request.getIdReserva())
                .orElseThrow(() -> new RuntimeException("Reserva no encontrada."));

        PedidoServicio pedido = pedidoServicioRepository.save(PedidoServicio.builder()
                .reserva(reserva)
                .fechaHora(LocalDateTime.now())
                .estado(EstadoPedido.ENTREGADO)
                .observacion(request.getObservacion())
                .build());

        for (PedidoServicioRequest.ItemPedidoRequest item : request.getItems()) {
            Producto producto = productoRepository.findById(item.getIdProducto())
                    .orElseThrow(() -> new RuntimeException("Producto no encontrado ID: " + item.getIdProducto()));

            if ("LIMPIEZA".equalsIgnoreCase(producto.getCategoria())
                    || producto.getPrecioVenta() == null
                    || producto.getPrecioVenta().compareTo(BigDecimal.ZERO) <= 0) {
                throw new IllegalArgumentException("El producto " + producto.getNombre() + " no está habilitado para cargos a huéspedes.");
            }
            if (producto.getStockActual().compareTo(item.getCantidad()) < 0) {
                throw new RuntimeException("Stock insuficiente para el producto: " + producto.getNombre());
            }

            // Descontar inventario automáticamente (RF29)
            producto.setStockActual(producto.getStockActual().subtract(item.getCantidad()));
            productoRepository.save(producto);

            detallePedidoRepository.save(DetallePedido.builder()
                    .id(new DetallePedidoId(pedido.getIdPedido(), producto.getIdProducto()))
                    .pedido(pedido)
                    .producto(producto)
                    .cantidad(item.getCantidad())
                    .precioUnitario(producto.getPrecioVenta())
                    .build());

            movimientoStockRepository.save(MovimientoStock.builder()
                    .producto(producto)
                    .tipo(TipoMovimientoStock.SALIDA_VENTA)
                    .cantidad(item.getCantidad())
                    .fechaHora(LocalDateTime.now())
                    .build());
        }
        return pedido;
    }

    @Override
    public List<PedidoServicio> listarPedidosPorReserva(Integer idReserva) {
        return pedidoServicioRepository.findByReservaIdReservaOrderByFechaHoraDesc(idReserva);
    }

    private Comprobante emitirComprobante(Pago pago, TipoComprobante tipo) {
        TipoComprobante tipoFinal = tipo != null ? tipo : TipoComprobante.BOLETA;
        String serie = tipoFinal == TipoComprobante.FACTURA ? "F001" : (tipoFinal == TipoComprobante.BOLETA ? "B001" : "T001");
        int siguienteNumero = comprobanteRepository.findTopByTipoOrderByNumeroDesc(tipoFinal)
                .map(c -> c.getNumero() + 1)
                .orElse(1);

        return comprobanteRepository.save(Comprobante.builder()
                .pago(pago)
                .tipo(tipoFinal)
                .serie(serie)
                .numero(siguienteNumero)
                .fechaEmision(LocalDateTime.now())
                .build());
    }
}
