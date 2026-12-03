package com.limasuite.backend.modelo;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Table(name = "producto")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Producto {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_producto")
    private Integer idProducto;

    @Column(name = "nombre", length = 100, nullable = false)
    private String nombre;

    @Column(name = "categoria", length = 40, nullable = false)
    private String categoria;

    @Column(name = "unidad_medida", length = 15, nullable = false)
    private String unidadMedida;

    @Column(name = "precio_venta", precision = 10, scale = 2, nullable = false)
    private BigDecimal precioVenta;

    @Column(name = "stock_actual", precision = 10, scale = 2, nullable = false)
    private BigDecimal stockActual;

    @Column(name = "stock_minimo", precision = 10, scale = 2, nullable = false)
    private BigDecimal stockMinimo;
}
