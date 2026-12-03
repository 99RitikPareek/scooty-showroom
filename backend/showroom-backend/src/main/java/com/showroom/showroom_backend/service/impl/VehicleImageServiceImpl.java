package com.showroom.showroom_backend.service.impl;

import com.showroom.showroom_backend.dto.vehicle.VehicleImageRequest;
import com.showroom.showroom_backend.dto.vehicle.VehicleImageResponse;
import com.showroom.showroom_backend.entity.Vehicle;
import com.showroom.showroom_backend.entity.VehicleImage;
import com.showroom.showroom_backend.exception.ResourceNotFoundException;
import com.showroom.showroom_backend.repository.VehicleImageRepository;
import com.showroom.showroom_backend.repository.VehicleRepository;
import com.showroom.showroom_backend.service.VehicleImageService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional
public class VehicleImageServiceImpl implements VehicleImageService {

    private static final Logger log = LoggerFactory.getLogger(VehicleImageServiceImpl.class);

    private static final Set<String> JPEG_MIMES = Set.of("image/jpeg", "image/jpg", "image/pjpeg");
    private static final Set<String> PNG_MIMES = Set.of("image/png", "image/x-png");
    private static final Set<String> WEBP_MIMES = Set.of("image/webp");

    private final VehicleImageRepository vehicleImageRepository;
    private final VehicleRepository vehicleRepository;

    @Value("${app.upload.dir:uploads}")
    private String uploadDir;

    public VehicleImageServiceImpl(
            VehicleImageRepository vehicleImageRepository,
            VehicleRepository vehicleRepository) {

        this.vehicleImageRepository = vehicleImageRepository;
        this.vehicleRepository = vehicleRepository;
    }

    @Override
    public VehicleImageResponse addImage(
            Long vehicleId,
            VehicleImageRequest request) {

        Vehicle vehicle = vehicleRepository.findById(vehicleId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Vehicle not found with id: " + vehicleId
                        ));

        String url = request.getImageUrl() != null ? request.getImageUrl().trim() : "";
        if (!isSafeImageUrl(url)) {
            throw new IllegalArgumentException("Image URL must use http://, https://, or /uploads/ path.");
        }

        VehicleImage image = new VehicleImage();

        image.setVehicle(vehicle);
        image.setImageUrl(url);
        image.setAltText(request.getAltText());
        image.setDisplayOrder(
                request.getDisplayOrder() != null
                        ? request.getDisplayOrder()
                        : 0
        );

        VehicleImage savedImage =
                vehicleImageRepository.save(image);

        return mapToResponse(savedImage);
    }

    @Override
    public VehicleImageResponse uploadImage(
            Long vehicleId,
            MultipartFile file,
            String altText,
            Integer displayOrder) {

        Vehicle vehicle = vehicleRepository.findById(vehicleId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Vehicle not found with id: " + vehicleId
                        ));

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Uploaded file cannot be empty");
        }

        String contentType = file.getContentType() != null ? file.getContentType().trim().toLowerCase() : "";
        String originalFilename = StringUtils.cleanPath(
                file.getOriginalFilename() != null ? file.getOriginalFilename() : ""
        );
        String extension = getFileExtension(originalFilename).toLowerCase();

        byte[] fileBytes;
        try {
            fileBytes = file.getBytes();
        } catch (IOException e) {
            throw new RuntimeException("Failed to read uploaded image file", e);
        }

        if (!isValidImageFile(extension, contentType, fileBytes)) {
            throw new IllegalArgumentException("Invalid image file. Only genuine JPG, JPEG, PNG, and WEBP images are supported.");
        }

        // TODO(security): Consider object storage / CDN with malware scanning for uploaded images.
        try {
            Path targetDir = Paths.get(uploadDir, "vehicles").toAbsolutePath().normalize();
            Files.createDirectories(targetDir);

            String uniqueFilename = UUID.randomUUID() + "_" + System.currentTimeMillis() + extension;
            Path targetFile = targetDir.resolve(uniqueFilename).normalize();

            // Security check against Path Traversal
            if (!targetFile.startsWith(targetDir)) {
                throw new IllegalArgumentException("Invalid target file path");
            }

            Files.write(targetFile, fileBytes, StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING);

            String imageUrl = "/uploads/vehicles/" + uniqueFilename;

            VehicleImage image = new VehicleImage();
            image.setVehicle(vehicle);
            image.setImageUrl(imageUrl);
            image.setAltText(altText);
            image.setDisplayOrder(displayOrder != null ? displayOrder : 0);

            VehicleImage savedImage = vehicleImageRepository.save(image);
            return mapToResponse(savedImage);

        } catch (IOException e) {
            throw new RuntimeException("Failed to store uploaded image file", e);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<VehicleImageResponse> getVehicleImages(
            Long vehicleId) {

        if (!vehicleRepository.existsById(vehicleId)) {
            throw new ResourceNotFoundException(
                    "Vehicle not found with id: " + vehicleId
            );
        }

        return vehicleImageRepository
                .findByVehicleIdOrderByDisplayOrderAsc(vehicleId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    public void deleteImage(
            Long vehicleId,
            Long imageId) {

        if (!vehicleRepository.existsById(vehicleId)) {
            throw new ResourceNotFoundException(
                    "Vehicle not found with id: " + vehicleId
            );
        }

        VehicleImage image = vehicleImageRepository.findById(imageId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Vehicle image not found with id: " + imageId
                        ));

        if (!image.getVehicle().getId().equals(vehicleId)) {
            throw new IllegalArgumentException(
                    "Image does not belong to this vehicle"
            );
        }

        deleteLocalFileIfPresent(image.getImageUrl());
        vehicleImageRepository.delete(image);
    }

    void deleteLocalFileIfPresent(String imageUrl) {
        if (imageUrl != null && imageUrl.startsWith("/uploads/vehicles/")) {
            try {
                String filename = imageUrl.substring("/uploads/vehicles/".length());
                Path baseDir = Paths.get(uploadDir, "vehicles").toAbsolutePath().normalize();
                Path filePath = baseDir.resolve(filename).normalize();
                if (!filePath.startsWith(baseDir)) {
                    log.warn("Skipped deleting file outside upload directory: {}", filename);
                    return;
                }
                Files.deleteIfExists(filePath);
            } catch (IOException e) {
                log.warn("Failed to delete local image file: {}", e.getMessage());
            }
        }
    }

    private boolean isSafeImageUrl(String url) {
        String lower = url.toLowerCase();
        return lower.startsWith("https://")
                || lower.startsWith("http://")
                || lower.startsWith("/uploads/");
    }

    private boolean isValidImageFile(String extension, String contentType, byte[] bytes) {
        if (bytes == null || bytes.length < 12) {
            return false;
        }
        return switch (extension) {
            case ".jpg", ".jpeg", ".jfif" -> JPEG_MIMES.contains(contentType) && isJpegMagic(bytes);
            case ".png" -> PNG_MIMES.contains(contentType) && isPngMagic(bytes);
            case ".webp" -> WEBP_MIMES.contains(contentType) && isWebpMagic(bytes);
            default -> false;
        };
    }

    private boolean isJpegMagic(byte[] b) {
        return (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF;
    }

    private boolean isPngMagic(byte[] b) {
        return (b[0] & 0xFF) == 0x89
                && b[1] == 0x50
                && b[2] == 0x4E
                && b[3] == 0x47
                && b[4] == 0x0D
                && b[5] == 0x0A
                && b[6] == 0x1A
                && b[7] == 0x0A;
    }

    private boolean isWebpMagic(byte[] b) {
        return b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P';
    }

    private String getFileExtension(String filename) {
        if (filename == null || filename.lastIndexOf('.') == -1) {
            return "";
        }
        return filename.substring(filename.lastIndexOf('.'));
    }

    private VehicleImageResponse mapToResponse(
            VehicleImage image) {

        return new VehicleImageResponse(
                image.getId(),
                image.getImageUrl(),
                image.getAltText(),
                image.getDisplayOrder()
        );
    }
}