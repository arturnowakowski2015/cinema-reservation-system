package com.cinema.config;

import com.cinema.entity.Role;
import com.cinema.entity.User;
import com.cinema.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class AdminSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.email}")
    private String adminEmail;

    @Value("${app.admin.password}")
    private String adminPassword;

    @Override
    public void run(String... args) {
        String email = adminEmail.trim().toLowerCase();
        var existing = userRepository.findByEmailIgnoreCase(email);
        if (existing.isEmpty()) {
            User admin = User.builder()
                    .email(email)
                    .passwordHash(passwordEncoder.encode(adminPassword))
                    .role(Role.ROLE_ADMIN)
                    .build();
            userRepository.save(admin);
            log.info("Admin user seeded: {}", email);
        } else {
            User u = existing.get();
            if (!passwordEncoder.matches(adminPassword, u.getPasswordHash())) {
                u.setPasswordHash(passwordEncoder.encode(adminPassword));
                userRepository.save(u);
                log.info("Admin password refreshed for: {}", email);
            }
        }
    }
}
