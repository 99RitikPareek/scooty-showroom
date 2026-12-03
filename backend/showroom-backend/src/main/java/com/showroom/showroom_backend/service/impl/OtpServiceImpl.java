package com.showroom.showroom_backend.service.impl;

import com.showroom.showroom_backend.entity.OtpToken;
import com.showroom.showroom_backend.repository.OtpTokenRepository;
import com.showroom.showroom_backend.service.OtpService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class OtpServiceImpl implements OtpService {

    private static final Logger logger = LoggerFactory.getLogger(OtpServiceImpl.class);
    private final OtpTokenRepository otpTokenRepository;
    private final SecureRandom random = new SecureRandom();

    public OtpServiceImpl(OtpTokenRepository otpTokenRepository) {
        this.otpTokenRepository = otpTokenRepository;
    }

    @Override
    @Transactional
    public void sendOtp(String phone) {
        String cleanPhone = phone.trim();

        // Generate 6-digit random OTP
        String otp = String.format("%06d", random.nextInt(1_000_000));

        OtpToken otpToken = new OtpToken();
        otpToken.setPhone(cleanPhone);
        otpToken.setOtp(otp);
        otpToken.setExpiryTime(LocalDateTime.now().plusMinutes(5));
        otpToken.setVerified(false);

        otpTokenRepository.save(otpToken);

        // TODO(security): Integrate actual SMS Gateway API (Fast2SMS / Twilio / MSG91) to send OTP
        String maskedPhone = cleanPhone.length() >= 4
                ? "******" + cleanPhone.substring(cleanPhone.length() - 4)
                : "****";
        logger.info("OTP generated for mobile [{}]", maskedPhone);
    }

    @Override
    @Transactional
    public boolean verifyOtp(String phone, String otp) {
        if (phone == null || otp == null) {
            return false;
        }
        String cleanPhone = phone.trim();
        String cleanOtp = otp.trim();

        Optional<OtpToken> optionalOtpToken = otpTokenRepository.findTopByPhoneOrderByCreatedAtDesc(cleanPhone);

        if (optionalOtpToken.isEmpty()) {
            return false;
        }

        OtpToken otpToken = optionalOtpToken.get();

        if (otpToken.isVerified() || otpToken.getExpiryTime().isBefore(LocalDateTime.now())) {
            return false;
        }

        boolean matches = MessageDigest.isEqual(
                otpToken.getOtp().getBytes(StandardCharsets.UTF_8),
                cleanOtp.getBytes(StandardCharsets.UTF_8)
        );
        if (matches) {
            otpToken.setVerified(true);
            otpTokenRepository.save(otpToken);
            return true;
        }

        return false;
    }
}
