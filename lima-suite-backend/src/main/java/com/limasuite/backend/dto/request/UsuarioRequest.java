package com.limasuite.backend.dto.request;
import com.limasuite.backend.enums.RolUsuario;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UsuarioRequest {
    @NotBlank @Size(min = 3, max = 50) private String username;
    @NotBlank @Size(min = 8, max = 100) private String password;
    @NotNull private RolUsuario rol;
    @NotNull private Integer idEmpleado;
}
