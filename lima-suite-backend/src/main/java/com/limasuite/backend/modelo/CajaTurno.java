package com.limasuite.backend.modelo;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "caja_turno")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class CajaTurno {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_caja_turno")
    private Integer idCajaTurno;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "id_empleado", nullable = false)
    private Empleado empleado;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "id_caja_general", nullable = false)
    private CajaGeneral cajaGeneral;

    @Column(name = "fecha_apertura", nullable = false)
    private LocalDateTime fechaApertura;

    @Column(name = "monto_apertura", precision = 10, scale = 2, nullable = false)
    private BigDecimal montoApertura;

    @Column(name = "fecha_cierre")
    private LocalDateTime fechaCierre;

    @Column(name = "monto_cierre_fisico", precision = 10, scale = 2)
    private BigDecimal montoCierreFisico;

    @Column(name = "monto_yape_verificado", precision = 10, scale = 2)
    private BigDecimal montoYapeVerificado;

    @Column(name = "diferencia_yape", precision = 10, scale = 2)
    private BigDecimal diferenciaYape;

    @Column(name = "observaciones", length = 255)
    private String observaciones;
}
