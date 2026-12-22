package com.fintrack.common.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

@Component
public class RestAuthEntryPoint implements AuthenticationEntryPoint {

    private final ErrorWriter writer;

    RestAuthEntryPoint(ErrorWriter writer) {
        this.writer = writer;
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException e)
            throws IOException {
        writer.write(response, HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Bạn cần đăng nhập");
    }

    void writeInvalidToken(HttpServletResponse response) throws IOException {
        writer.write(response, HttpStatus.UNAUTHORIZED, "TOKEN_INVALID",
                "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại");
    }
}
