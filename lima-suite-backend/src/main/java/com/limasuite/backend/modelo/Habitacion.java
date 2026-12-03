package com.limasuite.backend.modelo;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.limasuite.backend.enums.EstadoHabitacion;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "habitacion")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Habitacion {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_habitacion")
    private Integer idHabitacion;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "id_tipo_habitacion", nullable = false)
    private TipoHabitacion tipoHabitacion;

    @Column(name = "numero", length = 10, nullable = false, unique = true)
    private String numero;

    @Column(name = "piso", nullable = false)
    private Integer piso;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado", length = 20, nullable = false)
    @Builder.Default
    private EstadoHabitacion estado = EstadoHabitacion.LIBRE;

    @Column(name = "habilitada", nullable = false)
    @Builder.Default
    private Boolean habilitada = true;

    @Column(name = "motivo_bloqueo", length = 200)
    private String motivoBloqueo;
}
