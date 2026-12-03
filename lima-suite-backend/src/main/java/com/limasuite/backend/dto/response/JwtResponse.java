package com.limasuite.backend.dto.response;
import lombok.*;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class JwtResponse {
    private String token;
    @Builder.Default private String tipo = "Bearer";
    private Integer idUsuario;
    private String username;
    private String rol;
    private String nombreCompleto;
}
