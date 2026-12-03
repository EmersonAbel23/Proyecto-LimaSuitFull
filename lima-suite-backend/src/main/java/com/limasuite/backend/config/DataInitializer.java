package com.limasuite.backend.config;

import com.limasuite.backend.enums.EstadoHabitacion;
import com.limasuite.backend.enums.RolUsuario;
import com.limasuite.backend.modelo.*;
import com.limasuite.backend.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UsuarioRepository usuarioRepository;
    private final EmpleadoRepository empleadoRepository;
    private final TipoHabitacionRepository tipoHabitacionRepository;
    private final HabitacionRepository habitacionRepository;
    private final CajaGeneralRepository cajaGeneralRepository;
    private final ProductoRepository productoRepository;
    private final ProveedorRepository proveedorRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        cargarUsuariosYPersonal();
        cargarHabitaciones();
        cargarCajaGeneral();
        cargarProductosYProveedores();
        log.info(">>> LIMA SUITE v2.0: Base de datos y datos maestros cargados correctamente.");
    }

    private void cargarUsuariosYPersonal() {
        if (usuarioRepository.count() > 0) return;

        Usuario adminUser = usuarioRepository.save(Usuario.builder()
                .username("admin").password(passwordEncoder.encode("admin123"))
                .rol(RolUsuario.ADMINISTRADOR).estado("ACTIVO").build());
        empleadoRepository.save(Empleado.builder()
                .usuario(adminUser).cargo("Administrador General").tipoDocumento("DNI").nroDocumento("70000001")
                .nombres("Elías Fernando").apellidos("Poma Quispe").telefono("999111222")
                .email("admin@limasuite.pe").sueldoBase(new BigDecimal("2500.00")).fechaIngreso(LocalDate.now()).build());

        Usuario recepUser = usuarioRepository.save(Usuario.builder()
                .username("Emerson").password(passwordEncoder.encode("1204756"))
                .rol(RolUsuario.RECEPCION).estado("ACTIVO").build());
        empleadoRepository.save(Empleado.builder()
                .usuario(recepUser).cargo("Recepcionista").tipoDocumento("DNI").nroDocumento("70000002")
                .nombres("Emerson Abel").apellidos("Yauri Tapara").telefono("999333444")
                .email("recepcion@limasuite.pe").sueldoBase(new BigDecimal("1500.00")).fechaIngreso(LocalDate.now()).build());

        Usuario limpUser = usuarioRepository.save(Usuario.builder()
                .username("limpieza1").password(passwordEncoder.encode("limpieza123"))
                .rol(RolUsuario.LIMPIEZA).estado("ACTIVO").build());
        empleadoRepository.save(Empleado.builder()
                .usuario(limpUser).cargo("Personal de Limpieza").tipoDocumento("DNI").nroDocumento("70000003")
                .nombres("Gabriel Jared").apellidos("Flores Surco").telefono("999555666")
                .email("limpieza@limasuite.pe").sueldoBase(new BigDecimal("1300.00")).fechaIngreso(LocalDate.now()).build());
    }

    private void cargarHabitaciones() {
        if (tipoHabitacionRepository.count() > 0) return;

        TipoHabitacion simple = tipoHabitacionRepository.save(TipoHabitacion.builder()
                .nombre("Simple").descripcion("Cama 2 plazas, TV Smart, baño privado")
                .capacidadMax(2).tarifaBase(new BigDecimal("40.00")).build());
        TipoHabitacion jacuzziDoble = tipoHabitacionRepository.save(TipoHabitacion.builder()
                .nombre("Jacuzzi Doble").descripcion("Jacuzzi hidromasaje, cama Queen, TV, Cable")
                .capacidadMax(2).tarifaBase(new BigDecimal("70.00")).build());
        TipoHabitacion suiteJacuzzi = tipoHabitacionRepository.save(TipoHabitacion.builder()
                .nombre("Suite Jacuzzi").descripcion("Jacuzzi grande, cama King, TV, Cable, ambiente VIP")
                .capacidadMax(3).tarifaBase(new BigDecimal("90.00")).build());

        habitacionRepository.saveAll(List.of(
                Habitacion.builder().numero("101").piso(1).tipoHabitacion(suiteJacuzzi).estado(EstadoHabitacion.LIBRE).build(),
                Habitacion.builder().numero("102").piso(1).tipoHabitacion(jacuzziDoble).estado(EstadoHabitacion.LIBRE).build(),
                Habitacion.builder().numero("103").piso(1).tipoHabitacion(jacuzziDoble).estado(EstadoHabitacion.LIBRE).build(),
                Habitacion.builder().numero("104").piso(1).tipoHabitacion(simple).estado(EstadoHabitacion.LIBRE).build(),
                Habitacion.builder().numero("105").piso(1).tipoHabitacion(jacuzziDoble).estado(EstadoHabitacion.LIBRE).build(),
                Habitacion.builder().numero("106").piso(1).tipoHabitacion(suiteJacuzzi).estado(EstadoHabitacion.BLOQUEADA).habilitada(false).motivoBloqueo("Avería: aire acondicionado").build(),
                Habitacion.builder().numero("201").piso(2).tipoHabitacion(jacuzziDoble).estado(EstadoHabitacion.LIBRE).build(),
                Habitacion.builder().numero("202").piso(2).tipoHabitacion(simple).estado(EstadoHabitacion.LIBRE).build(),
                Habitacion.builder().numero("203").piso(2).tipoHabitacion(suiteJacuzzi).estado(EstadoHabitacion.LIBRE).build(),
                Habitacion.builder().numero("204").piso(2).tipoHabitacion(jacuzziDoble).estado(EstadoHabitacion.LIBRE).build(),
                Habitacion.builder().numero("205").piso(2).tipoHabitacion(simple).estado(EstadoHabitacion.LIBRE).build(),
                Habitacion.builder().numero("206").piso(2).tipoHabitacion(suiteJacuzzi).estado(EstadoHabitacion.LIBRE).build()
        ));
    }

    private void cargarCajaGeneral() {
        if (cajaGeneralRepository.count() > 0) return;
        cajaGeneralRepository.save(CajaGeneral.builder()
                .nombre("Caja Principal Lima Suite").descripcion("Fondo general del establecimiento")
                .saldoActual(new BigDecimal("1000.00")).build());
    }

    private void cargarProductosYProveedores() {
        if (productoRepository.count() == 0) {
            productoRepository.saveAll(List.of(
                    Producto.builder().nombre("Agua Mineral San Mateo 600ml").categoria("BEBIDAS").unidadMedida("UND")
                            .precioVenta(new BigDecimal("4.00")).stockActual(new BigDecimal("40")).stockMinimo(new BigDecimal("10")).build(),
                    Producto.builder().nombre("Gaseosa Inca Kola 500ml").categoria("BEBIDAS").unidadMedida("UND")
                            .precioVenta(new BigDecimal("5.00")).stockActual(new BigDecimal("35")).stockMinimo(new BigDecimal("10")).build(),
                    Producto.builder().nombre("Cerveza Pilsen Callao 330ml").categoria("BEBIDAS").unidadMedida("UND")
                            .precioVenta(new BigDecimal("8.00")).stockActual(new BigDecimal("48")).stockMinimo(new BigDecimal("12")).build(),
                    Producto.builder().nombre("Papas Lays Clásicas").categoria("SNACKS").unidadMedida("UND")
                            .precioVenta(new BigDecimal("4.50")).stockActual(new BigDecimal("25")).stockMinimo(new BigDecimal("8")).build(),
                    Producto.builder().nombre("Jabón Líquido Industrial 5L").categoria("LIMPIEZA").unidadMedida("GAL")
                            .precioVenta(new BigDecimal("0.00")).stockActual(new BigDecimal("8")).stockMinimo(new BigDecimal("3")).build(),
                    Producto.builder().nombre("Papel Higiénico Institucional x12").categoria("LIMPIEZA").unidadMedida("PAQ")
                            .precioVenta(new BigDecimal("0.00")).stockActual(new BigDecimal("15")).stockMinimo(new BigDecimal("5")).build()
            ));
        }

        if (proveedorRepository.count() == 0) {
            proveedorRepository.saveAll(List.of(
                    Proveedor.builder().ruc("20123456789").razonSocial("Distribuidora Lima SAC").telefono("999888777").email("compras@lima.com").direccion("Av. Argentina 1420, Lima").build(),
                    Proveedor.builder().ruc("20987654321").razonSocial("Insumos del Pacífico EIRL").telefono("988777666").email("ventas@pacifico.pe").direccion("Jr. Huallaga 450, Cercado").build()
            ));
        }
    }
}
