package com.limasuite.backend.service;

import com.limasuite.backend.dto.request.*;
import com.limasuite.backend.modelo.*;
import java.util.List;
import java.util.Map;

public interface RecepcionService {
    Map<String, Object> realizarCheckIn(CheckInRequest request, String username);
    Map<String, Object> realizarCheckOut(CheckOutRequest request);
    Reserva crearReserva(ReservaRequest request, String username);
    List<Reserva> listarReservas();
    Reserva cancelarReserva(Integer idReserva);
    PedidoServicio registrarPedidoRoomService(PedidoServicioRequest request);
    List<PedidoServicio> listarPedidosPorReserva(Integer idReserva);
}
