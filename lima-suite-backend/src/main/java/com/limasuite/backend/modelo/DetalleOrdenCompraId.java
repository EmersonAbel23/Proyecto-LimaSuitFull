package com.limasuite.backend.modelo;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.*;
import java.io.Serializable;

@Embeddable
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @EqualsAndHashCode
public class DetalleOrdenCompraId implements Serializable {
    @Column(name = "id_orden_compra")
    private Integer idOrdenCompra;

    @Column(name = "id_producto")
    private Integer idProducto;
}
