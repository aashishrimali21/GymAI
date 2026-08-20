package com.gymai;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.transaction.annotation.EnableTransactionManagement;

/**
 * The core entry point for the Hunter System Full-Stack Application.
 * This configures the component scanning, JPA entity mapping rules, 
 * and bootstraps the main TomCat container platform execution.
 */
@SpringBootApplication
@EnableJpaRepositories(basePackages = "com.gymai.repository")
@EnableTransactionManagement
public class GymAiSystemApplication {

    public static void main(String[] args) {
        SpringApplication.run(GymAiSystemApplication.class, args);
    }
}