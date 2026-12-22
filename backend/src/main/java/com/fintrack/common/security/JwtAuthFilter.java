package com.fintrack.common.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.web.filter.OncePerRequestFilter;

/** Cổng 1 đến 3 ở ARCHITECTURE.md mục 7. */
public class JwtAuthFilter extends OncePerRequestFilter {

    private static final String PREFIX = "Bearer ";

    private final JwtService jwtService;
    private final AuthUserLoader userLoader;
    private final RestAuthEntryPoint authEntryPoint;
    private final RestAccessDeniedHandler accessDeniedHandler;

    public JwtAuthFilter(
            JwtService jwtService,
            AuthUserLoader userLoader,
            RestAuthEntryPoint authEntryPoint,
            RestAccessDeniedHandler accessDeniedHandler) {
        this.jwtService = jwtService;
        this.userLoader = userLoader;
        this.authEntryPoint = authEntryPoint;
        this.accessDeniedHandler = accessDeniedHandler;
    }

    /** API đăng nhập bỏ qua token cũ mà trình duyệt có thể còn gửi kèm. */
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getServletPath().startsWith("/api/auth/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header == null || !header.startsWith(PREFIX)) {
            chain.doFilter(request, response);
            return;
        }

        AuthUser user = authenticate(header.substring(PREFIX.length()));
        if (user == null) {
            authEntryPoint.writeInvalidToken(response);
            return;
        }
        if (user.status() != UserStatus.ACTIVE) {
            accessDeniedHandler.writeAccountLocked(response);
            return;
        }

        // Vai trò lấy từ CSDL, không lấy từ token.
        var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + user.role()));
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(user, null, authorities));
        SecurityContextHolder.setContext(context);
        chain.doFilter(request, response);
    }

    private AuthUser authenticate(String token) {
        try {
            JwtService.Payload payload = jwtService.verify(token);
            return userLoader.loadById(payload.userId())
                    .filter(user -> user.tokenVersion() == payload.tokenVersion())
                    .orElse(null);
        } catch (JwtException | NumberFormatException e) {
            return null;
        }
    }
}
