package com.fintrack.auth;

import com.fintrack.common.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/** Gửi thư sau khi token đã lưu xong, ở luồng khác để người dùng không phải chờ máy chủ thư. */
@Component
class PasswordResetMailer {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetMailer.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final AppProperties properties;
    private final String mailHost;

    PasswordResetMailer(
            ObjectProvider<JavaMailSender> mailSender,
            AppProperties properties,
            @Value("${spring.mail.host:}") String mailHost) {
        this.mailSender = mailSender;
        this.properties = properties;
        this.mailHost = mailHost;
    }

    @Async
    @TransactionalEventListener
    public void send(PasswordResetRequested event) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(properties.mailFrom());
        message.setTo(event.email());
        message.setSubject("Đặt lại mật khẩu FinTrack");
        message.setText("""
                Chào %s,

                Mở link sau để đặt lại mật khẩu. Link có hiệu lực trong 30 phút và chỉ dùng được một lần:
                %s/reset-password?token=%s

                Nếu bạn không yêu cầu, hãy bỏ qua thư này.
                """.formatted(event.fullName(), properties.baseUrl(), event.token()));

        if (mailHost.isBlank()) {
            // Chỉ dành cho máy phát triển. Khi triển khai phải đặt MAIL_HOST, nếu không link sẽ nằm trong log.
            log.warn("MAIL_HOST đang trống nên thư không được gửi đi:\n{}", message.getText());
            return;
        }
        try {
            mailSender.getObject().send(message);
        } catch (MailException e) {
            log.error("Không gửi được thư đặt lại mật khẩu", e);
        }
    }
}
