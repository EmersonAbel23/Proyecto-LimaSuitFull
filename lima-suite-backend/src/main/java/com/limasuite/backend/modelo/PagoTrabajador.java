package com.limasuite.backend.modelo;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "pago_trabajador")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class PagoTrabajador {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_pago_trabajador")
    private Integer idPagoTrabajador;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "id_empleado", nullable = false)
    private Empleado empleado;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_caja_general", nullable = false)
    private CajaGeneral cajaGeneral;

    @Column(name = "periodo_mes", length = 7, nullable = false)
    private String periodoMes;

    @Column(name = "sueldo_base", precision = 10, scale = 2, nullable = false)
    private BigDecimal sueldoBase;

    @Column(name = "bonificaciones", precision = 10, scale = 2, nullable = false)
    @Builder.Default
    private BigDecimal bonificaciones = BigDecimal.ZERO;

    @Column(name = "descuentos", precision = 10, scale = 2, nullable = false)
    @Builder.Default
    private BigDecimal descuentos = BigDecimal.ZERO;

    @Column(name = "dias_trabajados")
    private Integer diasTrabajados;

    @Column(name = "dias_faltados")
    private Integer diasFaltados;

    @Column(name = "monto_neto", precision = 10, scale = 2)
    private BigDecimal montoNeto;

    @Column(name = "fecha_pago", nullable = false)
    private LocalDate fechaPago;
}
