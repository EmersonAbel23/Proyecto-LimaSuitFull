package com.limasuite.backend.service;

import com.limasuite.backend.dto.request.*;
import com.limasuite.backend.modelo.*;
import java.util.List;
import java.util.Map;

public interface CajaService {
    CajaTurno abrirCaja(AperturaCajaRequest request, String username);
    CajaTurno cerrarCaja(CierreCajaRequest request);
    CajaTurno obtenerTurnoActivo();
    boolean hayTurnoAbierto();
    MovimientoCaja registrarMovimiento(MovimientoCajaRequest request);
    List<MovimientoCaja> listarMovimientosTurnoActivo();
    List<Map<String, Object>> listarHistorialCheckouts();
    Map<String, Object> obtenerResumenArqueo();
    CajaGeneral obtenerCajaGeneral();
}
