package com.limasuite.backend.controller;

import com.limasuite.backend.dto.request.*;
import com.limasuite.backend.dto.response.ApiResponse;
import com.limasuite.backend.enums.EstadoAsistencia;
import com.limasuite.backend.enums.RolUsuario;
import com.limasuite.backend.modelo.*;
import com.limasuite.backend.repository.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminPersonalController {

    private final UsuarioRepository usuarioRepository;
    private final EmpleadoRepository empleadoRepository;
    private final AsistenciaRepository asistenciaRepository;
    private final PagoTrabajadorRepository pagoTrabajadorRepository;
    private final CajaGeneralRepository cajaGeneralRepository;
    private final PasswordEncoder passwordEncoder;

    // --- CRUD USUARIOS ---
    @GetMapping("/usuarios")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listarUsuarios() {
        List<Map<String, Object>> usuarios = usuarioRepository.findAll().stream()
                .sorted(Comparator.comparing(Usuario::getUsername, String.CASE_INSENSITIVE_ORDER))
                .map(this::mapearUsuario)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok("Usuarios del sistema", usuarios));
    }

    @PostMapping("/usuarios")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> crearUsuario(@Valid @RequestBody UsuarioRequest req) {
        String username = normalizarUsername(req.getUsername());
        validarRolGestable(req.getRol());
        if (usuarioRepository.existsByUsername(username)) {
            throw new RuntimeException("El nombre de usuario ya existe.");
        }
        Empleado empleado = obtenerEmpleadoDisponible(req.getIdEmpleado(), null);
        Usuario u = Usuario.builder()
                .username(username)
                .password(passwordEncoder.encode(req.getPassword()))
                .rol(req.getRol())
                .estado("ACTIVO")
                .build();
        Usuario guardado = usuarioRepository.save(u);
        empleado.setUsuario(guardado);
        empleadoRepository.save(empleado);
        return ResponseEntity.ok(ApiResponse.ok("Usuario creado", mapearUsuario(guardado)));
    }

    @PutMapping("/usuarios/{id}")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> actualizarUsuario(
            @PathVariable Integer id,
            @Valid @RequestBody ActualizarUsuarioRequest req,
            Authentication auth) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado."));
        if (usuario.getUsername().equalsIgnoreCase(auth.getName())) {
            throw new RuntimeException("No puedes editar la cuenta con la que has iniciado sesión.");
        }

        String username = normalizarUsername(req.getUsername());
        validarRolGestable(req.getRol());
        if (usuarioRepository.existsByUsernameAndIdUsuarioNot(username, id)) {
            throw new RuntimeException("El nombre de usuario ya está en uso.");
        }
        validarCambioAdministrador(usuario, req.getRol(), usuario.getEstado());

        Empleado empleadoNuevo = obtenerEmpleadoDisponible(req.getIdEmpleado(), id);
        Empleado empleadoActual = empleadoRepository.findByUsuarioIdUsuario(id).orElse(null);
        if (empleadoActual != null && !empleadoActual.getIdEmpleado().equals(empleadoNuevo.getIdEmpleado())) {
            empleadoActual.setUsuario(null);
            empleadoRepository.save(empleadoActual);
        }
        empleadoNuevo.setUsuario(usuario);
        empleadoRepository.save(empleadoNuevo);

        usuario.setUsername(username);
        usuario.setRol(req.getRol());
        Usuario guardado = usuarioRepository.save(usuario);
        return ResponseEntity.ok(ApiResponse.ok("Usuario actualizado", mapearUsuario(guardado)));
    }

    @PatchMapping("/usuarios/{id}/estado")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> cambiarEstadoUsuario(
            @PathVariable Integer id,
            @Valid @RequestBody EstadoUsuarioRequest req,
            Authentication auth) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado."));
        String nuevoEstado = req.getEstado().toUpperCase();
        if (nuevoEstado.equals("INACTIVO") && usuario.getUsername().equalsIgnoreCase(auth.getName())) {
            throw new RuntimeException("No puedes desactivar tu propia cuenta.");
        }
        validarCambioAdministrador(usuario, usuario.getRol(), nuevoEstado);
        usuario.setEstado(nuevoEstado);
        return ResponseEntity.ok(ApiResponse.ok("Estado de usuario actualizado", mapearUsuario(usuarioRepository.save(usuario))));
    }

    @PatchMapping("/usuarios/{id}/password")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> restablecerPassword(
            @PathVariable Integer id,
            @Valid @RequestBody RestablecerPasswordRequest req) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado."));
        usuario.setPassword(passwordEncoder.encode(req.getPassword()));
        usuario.setIntentosFallidos(0);
        usuario.setBloqueadoHasta(null);
        return ResponseEntity.ok(ApiResponse.ok("Contraseña restablecida", mapearUsuario(usuarioRepository.save(usuario))));
    }

    @PatchMapping("/usuarios/{id}/desbloquear")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> desbloquearUsuario(@PathVariable Integer id) {
        Usuario u = usuarioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));
        u.setIntentosFallidos(0);
        u.setBloqueadoHasta(null);
        return ResponseEntity.ok(ApiResponse.ok("Bloqueo de acceso retirado", mapearUsuario(usuarioRepository.save(u))));
    }

    private void validarRolGestable(RolUsuario rol) {
        if (rol == RolUsuario.CLIENTE) {
            throw new RuntimeException("Las cuentas de huéspedes se gestionan desde el módulo de huéspedes.");
        }
    }

    private String normalizarUsername(String username) {
        String normalizado = username.trim();
        if (normalizado.length() < 3 || normalizado.length() > 50) {
            throw new RuntimeException("El nombre de usuario debe tener entre 3 y 50 caracteres.");
        }
        return normalizado;
    }

    private Empleado obtenerEmpleadoDisponible(Integer idEmpleado, Integer idUsuarioActual) {
        Empleado empleado = empleadoRepository.findById(idEmpleado)
                .orElseThrow(() -> new RuntimeException("El colaborador seleccionado no existe."));
        if (empleado.getUsuario() != null
                && (idUsuarioActual == null || !idUsuarioActual.equals(empleado.getUsuario().getIdUsuario()))) {
            throw new RuntimeException("El colaborador ya tiene una cuenta de usuario vinculada.");
        }
        return empleado;
    }

    private void validarCambioAdministrador(Usuario usuario, RolUsuario nuevoRol, String nuevoEstado) {
        boolean esAdministradorActivo = usuario.getRol() == RolUsuario.ADMINISTRADOR
                && "ACTIVO".equalsIgnoreCase(usuario.getEstado());
        boolean seguiraAdministradorActivo = nuevoRol == RolUsuario.ADMINISTRADOR
                && "ACTIVO".equalsIgnoreCase(nuevoEstado);
        if (esAdministradorActivo && !seguiraAdministradorActivo
                && usuarioRepository.countByRolAndEstado(RolUsuario.ADMINISTRADOR, "ACTIVO") <= 1) {
            throw new RuntimeException("No se puede retirar o desactivar al único administrador activo.");
        }
    }

    private Map<String, Object> mapearUsuario(Usuario usuario) {
        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("idUsuario", usuario.getIdUsuario());
        respuesta.put("username", usuario.getUsername());
        respuesta.put("rol", usuario.getRol());
        respuesta.put("estado", usuario.getEstado());
        respuesta.put("intentosFallidos", usuario.getIntentosFallidos());
        respuesta.put("bloqueadoHasta", usuario.getBloqueadoHasta());

        empleadoRepository.findByUsuarioIdUsuario(usuario.getIdUsuario()).ifPresentOrElse(empleado -> {
            respuesta.put("idEmpleado", empleado.getIdEmpleado());
            respuesta.put("empleadoNombre", empleado.getNombres() + " " + empleado.getApellidos());
            respuesta.put("empleadoCargo", empleado.getCargo());
        }, () -> {
            respuesta.put("idEmpleado", null);
            respuesta.put("empleadoNombre", null);
            respuesta.put("empleadoCargo", null);
        });
        return respuesta;
    }

    // --- CRUD EMPLEADOS ---
    @GetMapping("/empleados")
    public ResponseEntity<ApiResponse<List<Empleado>>> listarEmpleados() {
        return ResponseEntity.ok(ApiResponse.ok("Lista de personal", empleadoRepository.findAll()));
    }

    @PostMapping("/empleados")
    public ResponseEntity<ApiResponse<Empleado>> crearEmpleado(@Valid @RequestBody EmpleadoRequest req) {
        Usuario usuario = req.getIdUsuario() != null ? usuarioRepository.findById(req.getIdUsuario()).orElse(null) : null;
        Empleado emp = Empleado.builder()
                .usuario(usuario).cargo(req.getCargo())
                .tipoDocumento(req.getTipoDocumento()).nroDocumento(req.getNroDocumento())
                .nombres(req.getNombres()).apellidos(req.getApellidos())
                .telefono(req.getTelefono()).email(req.getEmail())
                .sueldoBase(req.getSueldoBase())
                .fechaIngreso(req.getFechaIngreso() != null ? req.getFechaIngreso() : LocalDate.now())
                .build();
        return ResponseEntity.ok(ApiResponse.ok("Empleado registrado", empleadoRepository.save(emp)));
    }

    @PutMapping("/empleados/{id}")
    public ResponseEntity<ApiResponse<Empleado>> actualizarEmpleado(@PathVariable Integer id, @Valid @RequestBody EmpleadoRequest req) {
        Empleado emp = empleadoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Empleado no encontrado"));
        emp.setCargo(req.getCargo());
        emp.setTipoDocumento(req.getTipoDocumento());
        emp.setNroDocumento(req.getNroDocumento());
        emp.setNombres(req.getNombres());
        emp.setApellidos(req.getApellidos());
        emp.setTelefono(req.getTelefono());
        emp.setEmail(req.getEmail());
        emp.setSueldoBase(req.getSueldoBase());
        return ResponseEntity.ok(ApiResponse.ok("Empleado actualizado", empleadoRepository.save(emp)));
    }

    // --- CONTROL DE ASISTENCIA ---
    @PostMapping("/asistencias/marcar/{idEmpleado}")
    @Transactional
    public ResponseEntity<ApiResponse<Asistencia>> marcarAsistencia(@PathVariable Integer idEmpleado) {
        Empleado emp = empleadoRepository.findById(idEmpleado)
                .orElseThrow(() -> new RuntimeException("Empleado no encontrado"));
        LocalDate hoy = LocalDate.now();

        return asistenciaRepository.findFirstByEmpleadoIdEmpleadoAndFechaAndHoraSalidaIsNull(idEmpleado, hoy)
                .map(asistenciaAbierta -> {
                    if (asistenciaAbierta.getHoraEntrada() == null || asistenciaAbierta.getEstado() == EstadoAsistencia.FALTO) {
                        asistenciaAbierta.setEstado(EstadoAsistencia.ASISTIO);
                        asistenciaAbierta.setHoraEntrada(LocalTime.now());
                        asistenciaAbierta.setHoraSalida(null);
                    } else {
                        asistenciaAbierta.setHoraSalida(LocalTime.now());
                    }
                    return ResponseEntity.ok(ApiResponse.ok("Hora de salida registrada", asistenciaRepository.save(asistenciaAbierta)));
                })
                .orElseGet(() -> {
                    Asistencia nueva = Asistencia.builder()
                            .empleado(emp).fecha(hoy).horaEntrada(LocalTime.now()).estado(EstadoAsistencia.ASISTIO).build();
                    return ResponseEntity.ok(ApiResponse.ok("Hora de entrada registrada", asistenciaRepository.save(nueva)));
                });
    }

    @PutMapping("/asistencias/{idEmpleado}")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> registrarEstadoAsistencia(
            @PathVariable Integer idEmpleado,
            @Valid @RequestBody AsistenciaRequest req) {
        Empleado empleado = empleadoRepository.findById(idEmpleado)
                .orElseThrow(() -> new RuntimeException("Empleado no encontrado"));
        if (req.getFecha().isAfter(LocalDate.now())) {
            throw new RuntimeException("No se puede registrar asistencia en una fecha futura.");
        }
        Asistencia asistencia = asistenciaRepository.findFirstByEmpleadoIdEmpleadoAndFecha(idEmpleado, req.getFecha())
                .orElseGet(() -> Asistencia.builder()
                        .empleado(empleado)
                        .fecha(req.getFecha())
                        .build());

        asistencia.setEstado(req.getEstado());
        if (req.getEstado() == EstadoAsistencia.FALTO) {
            asistencia.setHoraEntrada(null);
            asistencia.setHoraSalida(null);
        } else if (asistencia.getHoraEntrada() == null) {
            asistencia.setHoraEntrada(LocalTime.now());
        }

        Asistencia guardada = asistenciaRepository.save(asistencia);
        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("idAsistencia", guardada.getIdAsistencia());
        respuesta.put("idEmpleado", empleado.getIdEmpleado());
        respuesta.put("fecha", guardada.getFecha());
        respuesta.put("estado", guardada.getEstado());
        respuesta.put("horaEntrada", guardada.getHoraEntrada());
        respuesta.put("horaSalida", guardada.getHoraSalida());
        return ResponseEntity.ok(ApiResponse.ok("Asistencia actualizada", respuesta));
    }

    @GetMapping("/asistencias")
    public ResponseEntity<ApiResponse<List<Asistencia>>> listarAsistencias(
            @RequestParam(required = false) LocalDate inicio,
            @RequestParam(required = false) LocalDate fin) {
        if ((inicio == null) != (fin == null)) {
            throw new RuntimeException("Debes indicar fecha de inicio y fin para filtrar asistencias.");
        }
        if (inicio != null && fin.isBefore(inicio)) {
            throw new RuntimeException("La fecha final no puede ser anterior a la fecha inicial.");
        }
        List<Asistencia> asistencias = inicio == null
                ? asistenciaRepository.findAll()
                : asistenciaRepository.findByFechaBetween(inicio, fin);
        return ResponseEntity.ok(ApiResponse.ok("Historial de asistencias", asistencias));
    }

    // --- PLANILLA / PAGO A TRABAJADORES ---
    @PostMapping("/planilla/pagar")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> procesarPagoTrabajador(@Valid @RequestBody PagoTrabajadorRequest req) {
        Empleado emp = empleadoRepository.findById(req.getIdEmpleado())
                .orElseThrow(() -> new RuntimeException("Empleado no encontrado"));
        if (pagoTrabajadorRepository.existsByEmpleadoIdEmpleadoAndPeriodoMes(emp.getIdEmpleado(), req.getPeriodoMes())) {
            throw new RuntimeException("Ya se procesó la planilla de este colaborador para el periodo " + req.getPeriodoMes() + ".");
        }

        YearMonth periodo;
        try {
            periodo = YearMonth.parse(req.getPeriodoMes());
        } catch (DateTimeParseException ex) {
            throw new RuntimeException("El periodo debe tener formato YYYY-MM.");
        }

        List<Asistencia> registrosPeriodo = asistenciaRepository.findByEmpleadoIdEmpleadoAndFechaBetween(
                emp.getIdEmpleado(), periodo.atDay(1), periodo.atEndOfMonth());
        int diasTrabajados = (int) registrosPeriodo.stream()
                .filter(asistencia -> asistencia.getEstado() == EstadoAsistencia.ASISTIO
                        || asistencia.getEstado() == EstadoAsistencia.TARDANZA
                        || (asistencia.getEstado() == null && asistencia.getHoraEntrada() != null))
                .count();
        int diasFaltados = (int) registrosPeriodo.stream()
                .filter(asistencia -> asistencia.getEstado() == EstadoAsistencia.FALTO)
                .count();
        if (diasTrabajados == 0) {
            throw new RuntimeException("No hay días trabajados registrados para este colaborador en el periodo seleccionado.");
        }

        BigDecimal salarioProporcional = emp.getSueldoBase()
                .multiply(BigDecimal.valueOf(diasTrabajados))
                .divide(BigDecimal.valueOf(30), 2, RoundingMode.HALF_UP);
        BigDecimal bonificaciones = req.getBonificaciones() != null ? req.getBonificaciones() : BigDecimal.ZERO;
        BigDecimal descuentos = req.getDescuentos() != null ? req.getDescuentos() : BigDecimal.ZERO;
        BigDecimal neto = salarioProporcional.add(bonificaciones).subtract(descuentos);
        if (neto.compareTo(BigDecimal.ZERO) < 0) {
            throw new RuntimeException("Los descuentos no pueden superar el sueldo calculado.");
        }

        CajaGeneral cajaGeneral = cajaGeneralRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new RuntimeException("Caja general no encontrada"));

        if (cajaGeneral.getSaldoActual().compareTo(neto) < 0) {
            throw new RuntimeException("Saldo insuficiente en Caja General para pagar la planilla.");
        }

        cajaGeneral.setSaldoActual(cajaGeneral.getSaldoActual().subtract(neto));
        cajaGeneralRepository.save(cajaGeneral);

        PagoTrabajador pago = pagoTrabajadorRepository.save(PagoTrabajador.builder()
                .empleado(emp)
                .cajaGeneral(cajaGeneral)
                .periodoMes(req.getPeriodoMes())
                .sueldoBase(emp.getSueldoBase())
                .bonificaciones(bonificaciones)
                .descuentos(descuentos)
                .diasTrabajados(diasTrabajados)
                .diasFaltados(diasFaltados)
                .montoNeto(neto)
                .fechaPago(LocalDate.now())
                .build());

        return ResponseEntity.ok(ApiResponse.ok("Pago de remuneración procesado", mapearPagoPlanilla(pago)));
    }

    @GetMapping("/planilla")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listarPagosTrabajadores() {
        List<Map<String, Object>> pagos = pagoTrabajadorRepository.findAll().stream()
                .map(this::mapearPagoPlanilla)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok("Historial de pagos de planilla", pagos));
    }

    private Map<String, Object> mapearPagoPlanilla(PagoTrabajador pago) {
        Map<String, Object> empleado = new HashMap<>();
        empleado.put("idEmpleado", pago.getEmpleado().getIdEmpleado());
        empleado.put("nombres", pago.getEmpleado().getNombres());
        empleado.put("apellidos", pago.getEmpleado().getApellidos());

        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("idPagoTrabajador", pago.getIdPagoTrabajador());
        respuesta.put("empleado", empleado);
        respuesta.put("periodoMes", pago.getPeriodoMes());
        respuesta.put("sueldoBase", pago.getSueldoBase());
        respuesta.put("diasTrabajados", pago.getDiasTrabajados());
        respuesta.put("diasFaltados", pago.getDiasFaltados());
        respuesta.put("bonificaciones", pago.getBonificaciones());
        respuesta.put("descuentos", pago.getDescuentos());
        respuesta.put("montoNeto", pago.getMontoNeto());
        respuesta.put("fechaPago", pago.getFechaPago());
        return respuesta;
    }
}
