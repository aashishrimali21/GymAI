package com.gymai.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/**
 * Sends transactional emails (verification, password reset).
 * Swap the body templates for HTML via MimeMessage if richer styling
 * is needed later.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from}")
    private String fromAddress;

    @Value("${app.frontend.base-url}")
    private String frontendBaseUrl;

    public void sendVerificationEmail(String toEmail, String token) {
        String link = frontendBaseUrl + "/auth/verify-email?token=" + token;
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(toEmail);
        message.setSubject("Verify your Gym AI System account");
        message.setText("Welcome! Please verify your email by clicking the link below:\n" + link
                + "\n\nThis link expires in 24 hours.");
        try {
            mailSender.send(message);
        } catch (Exception e) {
            log.warn("Failed to send verification email to {}: {}", toEmail, e.getMessage());
            log.info("Development verification link: {}", link);
        }
    }

    public void sendPasswordResetEmail(String toEmail, String token) {
        String link = frontendBaseUrl + "/auth/reset-password?token=" + token;
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(toEmail);
        message.setSubject("Reset your Gym AI System password");
        message.setText("We received a request to reset your password. Click the link below:\n" + link
                + "\n\nThis link expires in 1 hour. If you didn't request this, ignore this email.");
        try {
            mailSender.send(message);
        } catch (Exception e) {
            log.warn("Failed to send password reset email to {}: {}", toEmail, e.getMessage());
            log.info("Development password reset link: {}", link);
        }
    }
}
