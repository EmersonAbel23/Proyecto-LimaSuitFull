package com.limasuite.backend.dto.request;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ProveedorRequest {
    @NotBlank private String ruc;
    @NotBlank private String razonSocial;
    private String telefono;
    private String email;
    private String direccion;
}
