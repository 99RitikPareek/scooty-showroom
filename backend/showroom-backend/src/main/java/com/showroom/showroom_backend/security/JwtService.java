package com.showroom.showroom_backend.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import jakarta.annotation.PostConstruct;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Date;

@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);
    private static final long EXPIRATION_TIME = 1000L * 60 * 60 * 24;
    private static final int MIN_SECRET_BYTES = 32;

    @Value("${app.jwt.secret:}")
    private String secretKey;

    private final Environment environment;
    private SecretKey signingKey;

    public JwtService(Environment environment) {
        this.environment = environment;
    }

    @PostConstruct
    void initSigningKey() {
        if (secretKey != null && !secretKey.isBlank()) {
            byte[] keyBytes = secretKey.getBytes(StandardCharsets.UTF_8);
            if (keyBytes.length < MIN_SECRET_BYTES) {
                throw new IllegalStateException(
                        "app.jwt.secret must be at least 32 bytes for HS256 signing."
                );
            }
            this.signingKey = Keys.hmacShaKeyFor(keyBytes);
            return;
        }

        boolean isProd = Arrays.asList(environment.getActiveProfiles()).contains("prod");
        if (isProd) {
            throw new IllegalStateException(
                    "APP_JWT_SECRET must be configured when running with the 'prod' profile."
            );
        }

        byte[] randomBytes = new byte[MIN_SECRET_BYTES];
        new SecureRandom().nextBytes(randomBytes);
        this.signingKey = Keys.hmacShaKeyFor(randomBytes);
        log.error(
                "APP_JWT_SECRET is not configured. Generated an ephemeral instance-isolated JWT key; "
                        + "tokens will not survive restarts or scale across multiple instances."
        );
    }

    private SecretKey getSigningKey() {
        return signingKey;
    }

    public String generateToken(
            String email,
            String role) {

        return Jwts.builder()
                .subject(email)
                .claim("role", role)
                .issuedAt(new Date())
                .expiration(
                        new Date(
                                System.currentTimeMillis()
                                        + EXPIRATION_TIME
                        )
                )
                .signWith(getSigningKey(), Jwts.SIG.HS256)
                .compact();
    }

    public String extractEmail(String token) {

        return extractAllClaims(token)
                .getSubject();
    }

    public String extractRole(String token) {

        return extractAllClaims(token)
                .get("role", String.class);
    }

    public boolean isTokenValid(
            String token,
            String email) {

        Claims claims = extractAllClaims(token);
        String extractedEmail = claims.getSubject();
        Date expiration = claims.getExpiration();

        return extractedEmail != null
                && extractedEmail.equals(email)
                && expiration != null
                && !expiration.before(new Date());
    }

    private Claims extractAllClaims(String token) {

        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}