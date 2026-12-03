package com.showroom.showroom_backend.service.impl;

import com.showroom.showroom_backend.dto.admin.*;
import com.showroom.showroom_backend.entity.Admin;
import com.showroom.showroom_backend.entity.ShowroomSetting;
import com.showroom.showroom_backend.exception.ResourceNotFoundException;
import com.showroom.showroom_backend.repository.AdminRepository;
import com.showroom.showroom_backend.repository.ShowroomSettingRepository;
import com.showroom.showroom_backend.service.AdminService;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AdminServiceImpl implements AdminService {

    private final AdminRepository adminRepository;
    private final ShowroomSettingRepository showroomSettingRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminServiceImpl(
            AdminRepository adminRepository,
            ShowroomSettingRepository showroomSettingRepository,
            PasswordEncoder passwordEncoder) {

        this.adminRepository = adminRepository;
        this.showroomSettingRepository = showroomSettingRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public AdminResponse registerAdmin(AdminRequest request) {

        if (adminRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException(
                    "Admin already exists with email: " + request.getEmail()
            );
        }

        Admin admin = new Admin();

        admin.setName(request.getName());
        admin.setEmail(request.getEmail());
        admin.setPassword(
                passwordEncoder.encode(request.getPassword())
        );
        admin.setRole("ADMIN");
        admin.setActive(true);

        Admin savedAdmin = adminRepository.save(admin);

        return mapToResponse(savedAdmin);
    }

    @Override
    @Transactional(readOnly = true)
    public AdminResponse getAdminByEmail(String email) {

        Admin admin = adminRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Admin not found with email: " + email
                        )
                );

        return mapToResponse(admin);
    }

    @Override
    public AdminResponse updateProfile(String email, UpdateProfileRequest request) {

        Admin admin = adminRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Admin not found with email: " + email
                        )
                );

        admin.setName(request.getName().trim());
        Admin updatedAdmin = adminRepository.save(admin);

        return mapToResponse(updatedAdmin);
    }

    @Override
    public void changePassword(String email, ChangePasswordRequest request) {

        Admin admin = adminRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Admin not found with email: " + email
                        )
                );

        // Validate Current Password
        if (!passwordEncoder.matches(request.getCurrentPassword(), admin.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect.");
        }

        // Validate New Password & Confirm Password
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new IllegalArgumentException("New password and confirm password do not match.");
        }

        if (passwordEncoder.matches(request.getNewPassword(), admin.getPassword())) {
            throw new IllegalArgumentException("New password cannot be the same as the current password.");
        }

        admin.setPassword(passwordEncoder.encode(request.getNewPassword()));
        adminRepository.save(admin);
    }

    @Override
    @Transactional(readOnly = true)
    public ShowroomSettingsDTO getSettings() {
        return showroomSettingRepository.findAll()
                .stream()
                .findFirst()
                .map(this::mapToSettingsDTO)
                .orElseGet(ShowroomSettingsDTO::new);
    }

    @Override
    public ShowroomSettingsDTO updateSettings(ShowroomSettingsDTO settings) {
        if (settings == null) {
            return getSettings();
        }

        ShowroomSetting entity = showroomSettingRepository.findAll()
                .stream()
                .findFirst()
                .orElseGet(ShowroomSetting::new);

        ShowroomSettingsDTO defaults = new ShowroomSettingsDTO();
        entity.setShowroomName(
                settings.getShowroomName() != null && !settings.getShowroomName().isBlank()
                        ? settings.getShowroomName().trim()
                        : (entity.getShowroomName() != null ? entity.getShowroomName() : defaults.getShowroomName())
        );
        entity.setPhone(settings.getPhone() != null ? settings.getPhone() : entity.getPhone());
        entity.setEmail(settings.getEmail() != null ? settings.getEmail() : entity.getEmail());
        entity.setAddress(settings.getAddress() != null ? settings.getAddress() : entity.getAddress());
        entity.setOpeningHours(settings.getOpeningHours() != null ? settings.getOpeningHours() : entity.getOpeningHours());
        entity.setEmailAlertsEnquiries(
                settings.getEmailAlertsEnquiries() != null ? settings.getEmailAlertsEnquiries() : Boolean.TRUE
        );
        entity.setEmailAlertsTestRides(
                settings.getEmailAlertsTestRides() != null ? settings.getEmailAlertsTestRides() : Boolean.TRUE
        );
        entity.setAutoApprovalTestRides(
                settings.getAutoApprovalTestRides() != null ? settings.getAutoApprovalTestRides() : Boolean.FALSE
        );

        ShowroomSetting saved = showroomSettingRepository.save(entity);
        return mapToSettingsDTO(saved);
    }

    private ShowroomSettingsDTO mapToSettingsDTO(ShowroomSetting setting) {
        ShowroomSettingsDTO dto = new ShowroomSettingsDTO();
        if (setting.getShowroomName() != null) {
            dto.setShowroomName(setting.getShowroomName());
        }
        if (setting.getPhone() != null) {
            dto.setPhone(setting.getPhone());
        }
        if (setting.getEmail() != null) {
            dto.setEmail(setting.getEmail());
        }
        if (setting.getAddress() != null) {
            dto.setAddress(setting.getAddress());
        }
        if (setting.getOpeningHours() != null) {
            dto.setOpeningHours(setting.getOpeningHours());
        }
        dto.setEmailAlertsEnquiries(
                setting.getEmailAlertsEnquiries() != null ? setting.getEmailAlertsEnquiries() : Boolean.TRUE
        );
        dto.setEmailAlertsTestRides(
                setting.getEmailAlertsTestRides() != null ? setting.getEmailAlertsTestRides() : Boolean.TRUE
        );
        dto.setAutoApprovalTestRides(
                setting.getAutoApprovalTestRides() != null ? setting.getAutoApprovalTestRides() : Boolean.FALSE
        );
        return dto;
    }

    private AdminResponse mapToResponse(Admin admin) {

        return new AdminResponse(
                admin.getId(),
                admin.getName(),
                admin.getEmail(),
                admin.getRole(),
                admin.getActive(),
                admin.getCreatedAt(),
                admin.getUpdatedAt()
        );
    }
}