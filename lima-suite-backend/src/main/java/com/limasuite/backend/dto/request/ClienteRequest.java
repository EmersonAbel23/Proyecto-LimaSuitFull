package com.limasuite.backend.dto.request;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ClienteRequest {
    @NotBlank private String tipoDocumento;
    @NotBlank private String nroDocumento;
    @NotBlank private String nombres;
    @NotBlank private String apellidos;
    private String razonSocial;
    private String direccion;
    private String telefono;
    private String email;
}
