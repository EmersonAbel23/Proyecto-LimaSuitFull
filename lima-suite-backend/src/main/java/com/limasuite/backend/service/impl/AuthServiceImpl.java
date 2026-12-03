package com.limasuite.backend.service.impl;

import com.limasuite.backend.dto.request.LoginRequest;
import com.limasuite.backend.dto.response.JwtResponse;
import com.limasuite.backend.modelo.Usuario;
import com.limasuite.backend.repository.EmpleadoRepository;
import com.limasuite.backend.repository.UsuarioRepository;
import com.limasuite.backend.security.CustomUserDetailsService;
import com.limasuite.backend.security.JwtUtil;
import com.limasuite.backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.*;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private static final int MAX_INTENTOS = 6;
    private static final int MINUTOS_BLOQUEO = 15;

    private final UsuarioRepository usuarioRepository;
    private final EmpleadoRepository empleadoRepository;
    private final AuthenticationManager authenticationManager;
    private final CustomUserDetailsService userDetailsService;
    private final JwtUtil jwtUtil;

    @Override
    @Transactional(noRollbackFor = {BadCredentialsException.class, LockedException.class})
    public JwtResponse login(LoginRequest request) {
        Usuario usuario = usuarioRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new BadCredentialsException("Usuario o contraseña incorrectos."));

        if (usuario.getBloqueadoHasta() != null && usuario.getBloqueadoHasta().isAfter(LocalDateTime.now())) {
            throw new LockedException("Cuenta bloqueada temporalmente por múltiples intentos fallidos.");
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword()));
        } catch (BadCredentialsException e) {
            int nuevosIntentos = usuario.getIntentosFallidos() + 1;
            usuario.setIntentosFallidos(nuevosIntentos);
            if (nuevosIntentos >= MAX_INTENTOS) {
                usuario.setBloqueadoHasta(LocalDateTime.now().plusMinutes(MINUTOS_BLOQUEO));
                usuarioRepository.save(usuario);
                throw new LockedException("Usuario o contraseña incorrectos. Cuenta bloqueada por " + MINUTOS_BLOQUEO + " minutos.");
            }
            usuarioRepository.save(usuario);
            throw new BadCredentialsException("Usuario o contraseña incorrectos. Intentos restantes: " + (MAX_INTENTOS - nuevosIntentos) + ".");
        }

        usuario.setIntentosFallidos(0);
        usuario.setBloqueadoHasta(null);
        usuarioRepository.save(usuario);

        UserDetails userDetails = userDetailsService.loadUserByUsername(usuario.getUsername());
        String token = jwtUtil.generateToken(userDetails, usuario.getRol().name());
        String nombreCompleto = empleadoRepository.findByUsuarioIdUsuario(usuario.getIdUsuario())
                .map(emp -> emp.getNombres() + " " + emp.getApellidos())
                .orElse(usuario.getUsername());

        return JwtResponse.builder()
                .token(token).idUsuario(usuario.getIdUsuario())
                .username(usuario.getUsername()).rol(usuario.getRol().name())
                .nombreCompleto(nombreCompleto).build();
    }
}
