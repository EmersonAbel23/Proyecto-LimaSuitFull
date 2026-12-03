package com.limasuite.backend.security;

import com.limasuite.backend.modelo.Usuario;
import com.limasuite.backend.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Collections;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UsuarioRepository usuarioRepository;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        Usuario usuario = usuarioRepository.findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado: " + username));

        boolean accountNonLocked = usuario.getBloqueadoHasta() == null || usuario.getBloqueadoHasta().isBefore(LocalDateTime.now());
        boolean enabled = "ACTIVO".equalsIgnoreCase(usuario.getEstado());

        return new User(
                usuario.getUsername(),
                usuario.getPassword(),
                enabled, true, true, accountNonLocked,
                Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + usuario.getRol().name()))
        );
    }
}
