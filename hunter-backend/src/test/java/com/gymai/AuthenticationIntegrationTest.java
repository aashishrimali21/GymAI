package com.gymai;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertTrue;

public class AuthenticationIntegrationTest {

    @Test
    void testBcryptHashing() {
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        String hash = encoder.encode("Admin@123");
        assertTrue(encoder.matches("Admin@123", hash));
    }
}
