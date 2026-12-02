package com.gymai.service;

import com.gymai.dto.*;
import com.gymai.entity.AuthToken;
import com.gymai.entity.Role;
import com.gymai.entity.TokenType;
import com.gymai.entity.User;
import com.gymai.exception.EmailAlreadyExistsException;
import com.gymai.exception.InvalidCredentialsException;
import com.gymai.exception.InvalidTokenException;
import com.gymai.entity.MemberProfile;
import com.gymai.entity.TrainerProfile;
import com.gymai.repository.AuthTokenRepository;
import com.gymai.repository.MemberProfileRepository;
import com.gymai.repository.TrainerProfileRepository;
import com.gymai.repository.UserRepository;
import com.gymai.security.CustomUserDetails;
import com.gymai.security.JwtService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Core authentication business logic: registration, login, email
 * verification, and password reset.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final TrainerProfileRepository trainerProfileRepository;
    private final AuthTokenRepository authTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final EmailService emailService;

    @Value("${app.mail.verification-enabled:false}")
    private boolean mailVerificationEnabled;

    private static final long EMAIL_TOKEN_VALIDITY_HOURS = 24;
    private static final long RESET_TOKEN_VALIDITY_MINUTES = 60;

    /**
     * Registers a new user. Persistence (the part that must be atomic) happens in
     * {@link #persistNewUser}, which runs in its own transaction via Spring Data JPA's
     * repository save. Email sending is deliberately kept OUTSIDE that transaction and
     * wrapped in try/catch: a down/unconfigured SMTP server (e.g. local dev with
     * placeholder Gmail credentials) must never roll back a successful registration.
     */
    public ApiResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new EmailAlreadyExistsException("An account with this email already exists");
        }

        User user = persistNewUser(request);

        if (mailVerificationEnabled) {
            try {
                String token = generateAndStoreToken(user, TokenType.EMAIL_VERIFY, EMAIL_TOKEN_VALIDITY_HOURS * 60);
                emailService.sendVerificationEmail(user.getEmail(), token);
            } catch (Exception ex) {
                // Registration already succeeded and the user row is committed.
                // A mail-server hiccup should never undo that or fail the request.
                log.warn("Verification email could not be sent to {}: {}", user.getEmail(), ex.getMessage());
            }
            return ApiResponse.builder()
                    .success(true)
                    .message("Registration successful. Please check your email to verify your account.")
                    .build();
        }

        // Email verification is disabled (default for local/dev/demo use): the account
        // is usable immediately, no email is sent, no SMTP configuration is required.
        return ApiResponse.builder()
                .success(true)
                .message("Registration successful. You can now log in.")
                .build();
    }

    // NOTE: intentionally NOT @Transactional. It's called from register() in this same
    // class, and Spring's @Transactional proxy does not apply to same-class method calls
    // (a well-known AOP self-invocation limitation) — an annotation here would silently
    // do nothing. It doesn't need one anyway: this method makes a single
    // userRepository.save() call, and Spring Data JPA repository methods are each
    // individually transactional by default, so the write is already atomic.
    private User persistNewUser(RegisterRequest request) {
        // Public registration is strictly for MEMBER accounts (Trainers/Admins are provisioned by Admin)
        Role role = Role.MEMBER;

        User user = User.builder()
                .fullName(request.getFullName())
                .email(request.getEmail())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone())
                .role(role)
                .isEmailVerified(!mailVerificationEnabled)
                .isActive(true)
                .build();

        User savedUser = userRepository.save(user);

        if (role == Role.MEMBER) {
            MemberProfile profile = MemberProfile.builder()
                    .user(savedUser)
                    .build();
            memberProfileRepository.save(profile);
        } else if (role == Role.TRAINER) {
            TrainerProfile profile = TrainerProfile.builder()
                    .user(savedUser)
                    .build();
            trainerProfileRepository.save(profile);
        }

        return savedUser;
    }

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));

        if (!Boolean.TRUE.equals(user.getIsActive())) {
            throw new com.gymai.exception.BadRequestException("Your account has been deactivated. Please contact the gym administrator.");
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
            );
        } catch (org.springframework.security.authentication.DisabledException | org.springframework.security.authentication.LockedException ex) {
            throw new com.gymai.exception.BadRequestException("Your account has been deactivated. Please contact the gym administrator.");
        } catch (Exception ex) {
            throw new InvalidCredentialsException("Invalid email or password");
        }

        CustomUserDetails userDetails = new CustomUserDetails(user);
        String jwt = jwtService.generateToken(userDetails);

        return AuthResponse.builder()
                .accessToken(jwt)
                .tokenType("Bearer")
                .userId(user.getUserId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .role(user.getRole())
                .build();
    }

    @Transactional
    public ApiResponse verifyEmail(String token) {
        AuthToken authToken = authTokenRepository.findByTokenAndTokenType(token, TokenType.EMAIL_VERIFY)
                .orElseThrow(() -> new InvalidTokenException("Invalid or expired verification link"));

        if (authToken.isExpired()) {
            throw new InvalidTokenException("Verification link has expired. Please request a new one.");
        }

        User user = authToken.getUser();
        user.setIsEmailVerified(true);
        userRepository.save(user);
        authTokenRepository.delete(authToken);

        return ApiResponse.builder()
                .success(true)
                .message("Email verified successfully. You can now log in.")
                .build();
    }

    @Transactional
    public ApiResponse forgotPassword(ForgotPasswordRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new com.gymai.exception.BadRequestException("No account found with this email address"));

        authTokenRepository.deleteByUser_UserIdAndTokenType(user.getUserId(), TokenType.PASSWORD_RESET);

        String token = generateAndStoreToken(user, TokenType.PASSWORD_RESET, RESET_TOKEN_VALIDITY_MINUTES);
        emailService.sendPasswordResetEmail(user.getEmail(), token);

        return ApiResponse.builder()
                .success(true)
                .message("Password reset link sent to your email.")
                .build();
    }

    @Transactional
    public ApiResponse resetPassword(ResetPasswordRequest request) {
        AuthToken authToken = authTokenRepository.findByTokenAndTokenType(request.getToken(), TokenType.PASSWORD_RESET)
                .orElseThrow(() -> new InvalidTokenException("Invalid or expired reset link"));

        if (authToken.isExpired()) {
            throw new InvalidTokenException("Reset link has expired. Please request a new one.");
        }

        User user = authToken.getUser();
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
        authTokenRepository.delete(authToken);

        return ApiResponse.builder()
                .success(true)
                .message("Password reset successfully. You can now log in with your new password.")
                .build();
    }

    private String generateAndStoreToken(User user, TokenType type, long validityMinutes) {
        String token = UUID.randomUUID().toString();
        AuthToken authToken = AuthToken.builder()
                .user(user)
                .token(token)
                .tokenType(type)
                .expiresAt(LocalDateTime.now().plusMinutes(validityMinutes))
                .build();
        authTokenRepository.save(authToken);
        return token;
    }
}
