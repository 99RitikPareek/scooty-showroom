package com.showroom.showroom_backend;

import com.showroom.showroom_backend.dto.admin.ShowroomSettingsDTO;
import com.showroom.showroom_backend.entity.Admin;
import com.showroom.showroom_backend.entity.Brand;
import com.showroom.showroom_backend.entity.Enquiry;
import com.showroom.showroom_backend.entity.Offer;
import com.showroom.showroom_backend.entity.OtpToken;
import com.showroom.showroom_backend.entity.Vehicle;
import com.showroom.showroom_backend.entity.VehicleType;
import com.showroom.showroom_backend.repository.AdminRepository;
import com.showroom.showroom_backend.repository.BrandRepository;
import com.showroom.showroom_backend.repository.CustomerRepository;
import com.showroom.showroom_backend.repository.EnquiryRepository;
import com.showroom.showroom_backend.repository.OfferRepository;
import com.showroom.showroom_backend.repository.OtpTokenRepository;
import com.showroom.showroom_backend.repository.ShowroomSettingRepository;
import com.showroom.showroom_backend.repository.VehicleImageRepository;
import com.showroom.showroom_backend.repository.VehicleRepository;
import com.showroom.showroom_backend.security.JwtService;
import com.showroom.showroom_backend.service.AdminService;
import com.showroom.showroom_backend.service.OfferService;
import com.showroom.showroom_backend.service.OtpService;
import com.showroom.showroom_backend.service.VehicleImageService;
import com.showroom.showroom_backend.service.VehicleService;
import com.showroom.showroom_backend.config.AdminSeeder;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class SecurityAndBugFixesIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private AdminRepository adminRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private OtpTokenRepository otpTokenRepository;

    @Autowired
    private BrandRepository brandRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private VehicleImageRepository vehicleImageRepository;

    @Autowired
    private OfferRepository offerRepository;

    @Autowired
    private EnquiryRepository enquiryRepository;

    @Autowired
    private ShowroomSettingRepository showroomSettingRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private OtpService otpService;

    @Autowired
    private AdminService adminService;

    @Autowired
    private AdminSeeder adminSeeder;

    @Autowired
    private VehicleService vehicleService;

    @Autowired
    private VehicleImageService vehicleImageService;

    @Autowired
    private OfferService offerService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders
                .webAppContextSetup(context)
                .apply(SecurityMockMvcConfigurers.springSecurity())
                .build();

        enquiryRepository.deleteAll();
        offerRepository.deleteAll();
        vehicleImageRepository.deleteAll();
        vehicleRepository.deleteAll();
        otpTokenRepository.deleteAll();
        customerRepository.deleteAll();
        adminRepository.deleteAll();
        showroomSettingRepository.deleteAll();
    }

    @Test
    void adminEndpointsRequireAdminRoleAndDenyAnonymousOrCustomer() throws Exception {
        Admin admin = createAdmin("boss@showroom.com", "StrongPass123!");
        String adminToken = jwtService.generateToken(admin.getEmail(), "ADMIN");

        // Create a customer via OTP
        otpService.sendOtp("9876543210");
        OtpToken tokenEntity = otpTokenRepository.findTopByPhoneOrderByCreatedAtDesc("9876543210").orElseThrow();
        String customerPayload = """
                {
                  "name": "Test Customer",
                  "phone": "9876543210",
                  "password": "CustomerPass123",
                  "otp": "%s"
                }
                """.formatted(tokenEntity.getOtp());

        mockMvc.perform(post("/api/customer/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(customerPayload))
                .andExpect(status().isCreated());

        String customerToken = jwtService.generateToken("9876543210", "CUSTOMER");

        String registerAdminJson = """
                {
                  "name": "Attacker",
                  "email": "attacker@example.com",
                  "password": "Password123!"
                }
                """;

        // Unauthenticated cannot register an admin
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerAdminJson))
                .andExpect(status().isUnauthorized());

        // Customer cannot register an admin or hit /api/admin/**
        mockMvc.perform(post("/api/auth/register")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerAdminJson))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/settings")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/admin/settings")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"showroomName\":\"Hacked\"}"))
                .andExpect(status().isForbidden());

        // Admin CAN access /api/admin/settings and register new admin
        mockMvc.perform(get("/api/admin/settings")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"));

        mockMvc.perform(post("/api/auth/register")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Staff Admin",
                                  "email": "staff@showroom.com",
                                  "password": "StaffPassword123!"
                                }
                                """))
                .andExpect(status().isCreated());
    }

    @Test
    void adminSeederPreservesExistingAdminPasswordAcrossRestarts() {
        Admin admin = createAdmin("admin@showroom.com", "CustomSecurePass99!");
        String originalHash = admin.getPassword();

        adminSeeder.run();

        Admin reloaded = adminRepository.findByEmail("admin@showroom.com").orElseThrow();
        assertThat(reloaded.getPassword()).isEqualTo(originalHash);
        assertThat(passwordEncoder.matches("CustomSecurePass99!", reloaded.getPassword())).isTrue();
        assertThat(brandRepository.findByNameIgnoreCase("Suzuki")).isPresent();
        assertThat(brandRepository.findByNameIgnoreCase("Kinetic EV")).isPresent();
    }

    @Test
    void adminSettingsPersistInDatabase() {
        ShowroomSettingsDTO update = new ShowroomSettingsDTO();
        update.setShowroomName("Shri Hari Suzuki Guna Updated");
        update.setPhone("+91 99999 88888");
        update.setEmailAlertsEnquiries(false);
        update.setAutoApprovalTestRides(true);

        adminService.updateSettings(update);

        assertThat(showroomSettingRepository.count()).isEqualTo(1);
        ShowroomSettingsDTO loaded = adminService.getSettings();
        assertThat(loaded.getShowroomName()).isEqualTo("Shri Hari Suzuki Guna Updated");
        assertThat(loaded.getEmailAlertsEnquiries()).isFalse();
        assertThat(loaded.getAutoApprovalTestRides()).isTrue();
    }

    @Test
    void sendOtpDoesNotExposeOtpAndOtpIsSingleUseAndRequiredForRegistration() throws Exception {
        mockMvc.perform(post("/api/customer/auth/send-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"9123456789\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.otp").doesNotExist())
                .andExpect(jsonPath("$.message").exists());

        OtpToken savedOtp = otpTokenRepository.findTopByPhoneOrderByCreatedAtDesc("9123456789").orElseThrow();

        // Missing OTP is rejected on registration
        mockMvc.perform(post("/api/customer/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "No Otp User",
                                  "phone": "9123456789",
                                  "password": "ValidPassword123"
                                }
                                """))
                .andExpect(status().isBadRequest());

        // Single-use OTP succeeds once and fails on reuse
        assertThat(otpService.verifyOtp("9123456789", savedOtp.getOtp())).isTrue();
        assertThat(otpService.verifyOtp("9123456789", savedOtp.getOtp())).isFalse();
    }

    @Test
    void corsAllowsConfiguredOriginAndBlocksArbitraryOrigin() throws Exception {
        mockMvc.perform(options("/api/vehicles")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));

        mockMvc.perform(options("/api/vehicles")
                        .header("Origin", "https://evil.example.com")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }

    @Test
    void vehicleCategoryFilterMatchesSmartCategoryWithoutLeakingBikesIntoScooter() {
        Brand brand = brandRepository.findByNameIgnoreCase("Suzuki")
                .orElseGet(() -> brandRepository.save(new Brand("Suzuki", "https://example.com/logo.png")));

        saveVehicle(brand, "Burgman Street", "Burgman", null, "Petrol");
        saveVehicle(brand, "Apache RTR 200", "RTR", "BIKE", "Petrol");
        saveVehicle(brand, "Access EV", "Access", null, "Petrol");

        var scooterPage = vehicleService.filterVehicles(
                null, null, null, null, null, null, null, null, "SCOOTER", null, 0, 10, "createdAt", "desc"
        );
        assertThat(scooterPage.getContent()).extracting("name").containsExactly("Burgman Street");

        var evPage = vehicleService.filterVehicles(
                null, null, null, null, null, null, null, null, "ELECTRIC", null, 0, 10, "createdAt", "desc"
        );
        assertThat(evPage.getContent()).extracting("name").containsExactly("Access EV");

        Brand kineticBrand = brandRepository.findByNameIgnoreCase("Kinetic EV")
                .orElseGet(() -> brandRepository.save(new Brand("Kinetic EV", null)));
        saveVehicle(kineticBrand, "DX+", "DX", "ELECTRIC", "ELECTRIC");

        var kineticByKeyword = vehicleService.filterVehicles(
                "Kinetic", null, null, null, null, null, null, null, "ELECTRIC", null, 0, 10, "createdAt", "desc"
        );
        assertThat(kineticByKeyword.getContent()).extracting("name").containsExactly("DX+");
    }

    @Test
    void imageUploadValidatesMagicBytesAndVehicleDeleteHandlesDependencies() {
        Brand brand = brandRepository.findByNameIgnoreCase("Suzuki")
                .orElseGet(() -> brandRepository.save(new Brand("Suzuki", "https://example.com/logo.png")));
        Vehicle vehicle = saveVehicle(brand, "Access 125", "Access", "SCOOTER", "Petrol");

        // Spoofed MIME + extension with HTML payload must be rejected
        MockMultipartFile spoofed = new MockMultipartFile(
                "file",
                "evil.jpg",
                "image/jpeg",
                "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8)
        );
        assertThatThrownBy(() -> vehicleImageService.uploadImage(vehicle.getId(), spoofed, "spoof", 0))
                .isInstanceOf(IllegalArgumentException.class);

        // Genuine PNG header succeeds
        byte[] validPng = new byte[]{
                (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
                0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52
        };
        MockMultipartFile realPng = new MockMultipartFile("file", "scooty.png", "image/png", validPng);
        var uploaded = vehicleImageService.uploadImage(vehicle.getId(), realPng, "front", 0);
        assertThat(uploaded.getImageUrl()).startsWith("/uploads/vehicles/");

        // Enquiry blocks deletion with clear IllegalStateException (409) instead of FK 500
        Enquiry enquiry = new Enquiry();
        enquiry.setVehicle(vehicle);
        enquiry.setCustomerName("Rohan");
        enquiry.setEmail("rohan@example.com");
        enquiry.setPhone("9876501234");
        enquiry.setStatus("NEW");
        enquiryRepository.save(enquiry);

        assertThatThrownBy(() -> vehicleService.deleteVehicle(vehicle.getId()))
                .isInstanceOf(IllegalStateException.class);

        // Once enquiry is removed, deleteVehicle cleans up images & succeeds
        enquiryRepository.delete(enquiry);
        vehicleService.deleteVehicle(vehicle.getId());
        assertThat(vehicleRepository.findById(vehicle.getId())).isEmpty();
        assertThat(vehicleImageRepository.findByVehicleIdOrderByDisplayOrderAsc(vehicle.getId())).isEmpty();
    }

    @Test
    void activeOffersFilterRespectsStartAndEndDates() {
        Brand brand = brandRepository.findByNameIgnoreCase("Suzuki")
                .orElseGet(() -> brandRepository.save(new Brand("Suzuki", "https://example.com/logo.png")));
        Vehicle vehicle = saveVehicle(brand, "Avenis 125", "Avenis", "SCOOTER", "Petrol");

        Offer expired = new Offer();
        expired.setVehicle(vehicle);
        expired.setTitle("Expired Offer");
        expired.setDiscountType("FLAT");
        expired.setDiscountValue(BigDecimal.valueOf(2000));
        expired.setStartDate(LocalDate.now().minusDays(10));
        expired.setEndDate(LocalDate.now().minusDays(1));
        expired.setActive(true);
        offerRepository.save(expired);

        Offer valid = new Offer();
        valid.setVehicle(vehicle);
        valid.setTitle("Current Offer");
        valid.setDiscountType("FLAT");
        valid.setDiscountValue(BigDecimal.valueOf(3000));
        valid.setStartDate(LocalDate.now().minusDays(1));
        valid.setEndDate(LocalDate.now().plusDays(5));
        valid.setActive(true);
        offerRepository.save(valid);

        assertThat(offerService.getActiveOffers())
                .extracting("title")
                .containsExactly("Current Offer");
    }

    private Admin createAdmin(String email, String rawPassword) {
        Admin admin = new Admin();
        admin.setName("Admin");
        admin.setEmail(email);
        admin.setPassword(passwordEncoder.encode(rawPassword));
        admin.setRole("ADMIN");
        admin.setActive(true);
        return adminRepository.save(admin);
    }

    private Vehicle saveVehicle(Brand brand, String name, String model, String category, String fuelType) {
        Vehicle v = new Vehicle();
        v.setBrand(brand);
        v.setName(name);
        v.setModel(model);
        v.setVehicleType(VehicleType.NEW);
        v.setCategory(category);
        v.setFuelType(fuelType);
        v.setPrice(BigDecimal.valueOf(95000));
        v.setAvailable(true);
        v.setFeatured(false);
        return vehicleRepository.save(v);
    }
}
