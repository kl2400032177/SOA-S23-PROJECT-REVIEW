package com.klu.user.config;

import com.klu.user.entity.User;
import com.klu.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AdminSeeder implements CommandLineRunner {

    private final UserRepository userRepository;

    @Override
    public void run(String... args) {
        if (!userRepository.existsByEmail("admin@starlight.com")) {
            User admin = new User();
            admin.setName("Admin");
            admin.setEmail("admin@starlight.com");
            admin.setPassword(new BCryptPasswordEncoder().encode("admin123"));
            admin.setRole("PROPERTY_ADMIN");
            userRepository.save(admin);
        }
    }

}