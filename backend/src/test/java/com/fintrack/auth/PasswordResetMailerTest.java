package com.fintrack.auth;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.fintrack.common.config.AppProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

class PasswordResetMailerTest {

    private static final PasswordResetRequested EVENT = new PasswordResetRequested("an@example.com", "An", "abc-123");

    private final JavaMailSender sender = mock(JavaMailSender.class);
    @SuppressWarnings("unchecked")
    private final ObjectProvider<JavaMailSender> provider = mock(ObjectProvider.class);

    @BeforeEach
    void setUp() {
        when(provider.getObject()).thenReturn(sender);
    }

    private PasswordResetMailer mailer(String host) {
        AppProperties properties = new AppProperties("", "https://fintrack.vn", "no-reply@fintrack.vn", "", "");
        return new PasswordResetMailer(provider, properties, host);
    }

    @Test
    void guiThuCoLinkDatLai() {
        mailer("smtp.example.com").send(EVENT);
        ArgumentCaptor<SimpleMailMessage> sent = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(sender).send(sent.capture());
        assertArrayEquals(new String[] {"an@example.com"}, sent.getValue().getTo());
        assertTrue(sent.getValue().getText().contains("https://fintrack.vn/reset-password?token=abc-123"));
    }

    @Test
    void chuaCauHinhMayChuThu_khongGui_mayChuLoi_khongNemNgoaiLe() {
        mailer("").send(EVENT);
        verify(sender, never()).send(any(SimpleMailMessage.class));

        doThrow(new MailSendException("lỗi")).when(sender).send(any(SimpleMailMessage.class));
        assertDoesNotThrow(() -> mailer("smtp.example.com").send(EVENT));
    }
}
