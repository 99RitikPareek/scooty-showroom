package com.showroom.showroom_backend.config;

import com.showroom.showroom_backend.entity.Admin;
import com.showroom.showroom_backend.entity.Brand;
import com.showroom.showroom_backend.repository.AdminRepository;
import com.showroom.showroom_backend.repository.BrandRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AdminSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    private final AdminRepository adminRepository;
    private final BrandRepository brandRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.seed.admin-email:admin@showroom.com}")
    private String seedAdminEmail;

    @Value("${app.seed.admin-password:}")
    private String seedAdminPassword;

    public AdminSeeder(
            AdminRepository adminRepository,
            BrandRepository brandRepository,
            PasswordEncoder passwordEncoder) {
        this.adminRepository = adminRepository;
        this.brandRepository = brandRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (adminRepository.count() == 0) {
            if (seedAdminPassword == null || seedAdminPassword.isBlank()) {
                log.warn("No admin user found and APP_ADMIN_PASSWORD is not configured; skipping initial admin seeding.");
            } else if (seedAdminPassword.length() < 8) {
                log.warn("APP_ADMIN_PASSWORD must be at least 8 characters; skipping initial admin seeding.");
            } else {
                Admin admin = new Admin();
                admin.setName("Showroom Admin");
                admin.setEmail(seedAdminEmail.trim());
                admin.setPassword(passwordEncoder.encode(seedAdminPassword));
                admin.setRole("ADMIN");
                admin.setActive(true);
                adminRepository.save(admin);
                log.info("Initial admin user created for email: {}", admin.getEmail());
            }
        }

        seedBrandIfMissing("Suzuki", "https://upload.wikimedia.org/wikipedia/commons/1/12/Suzuki_logo_2015.png");
        if (brandRepository.findByNameIgnoreCase("Kinetic").isEmpty()) {
            seedBrandIfMissing("Kinetic EV", null);
        }
    }

    private void seedBrandIfMissing(String name, String logoUrl) {
        if (brandRepository.findByNameIgnoreCase(name).isEmpty()) {
            Brand brand = new Brand(name, logoUrl);
            brand.setActive(true);
            brandRepository.save(brand);
            log.info("Default brand created: {}", name);
        }
    }
}
