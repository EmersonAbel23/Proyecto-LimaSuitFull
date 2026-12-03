package com.limasuite.backend.modelo;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "caja_general")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class CajaGeneral {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_caja_general")
    private Integer idCajaGeneral;

    @Column(name = "nombre", length = 50, nullable = false)
    private String nombre;

    @Column(name = "descripcion", length = 150)
    private String descripcion;

    @Column(name = "saldo_actual", precision = 10, scale = 2, nullable = false)
    @Builder.Default
    private BigDecimal saldoActual = BigDecimal.ZERO;
}
