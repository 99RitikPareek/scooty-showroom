package com.showroom.showroom_backend.service.impl;

import com.showroom.showroom_backend.dto.vehicle.VehicleImageRequest;
import com.showroom.showroom_backend.dto.vehicle.VehicleImageResponse;
import com.showroom.showroom_backend.dto.vehicle.VehiclePageResponse;
import com.showroom.showroom_backend.dto.vehicle.VehicleRequest;
import com.showroom.showroom_backend.dto.vehicle.VehicleResponse;
import com.showroom.showroom_backend.entity.Brand;
import com.showroom.showroom_backend.entity.Offer;
import com.showroom.showroom_backend.entity.Vehicle;
import com.showroom.showroom_backend.entity.VehicleImage;
import com.showroom.showroom_backend.entity.VehicleType;
import com.showroom.showroom_backend.exception.ResourceNotFoundException;
import com.showroom.showroom_backend.repository.BrandRepository;
import com.showroom.showroom_backend.repository.EnquiryRepository;
import com.showroom.showroom_backend.repository.OfferRepository;
import com.showroom.showroom_backend.repository.TestRideRepository;
import com.showroom.showroom_backend.repository.VehicleImageRepository;
import com.showroom.showroom_backend.repository.VehicleRepository;
import com.showroom.showroom_backend.service.VehicleImageService;
import com.showroom.showroom_backend.service.VehicleService;
import com.showroom.showroom_backend.specification.VehicleSpecification;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional
public class VehicleServiceImpl implements VehicleService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "id",
            "name",
            "price",
            "createdAt",
            "updatedAt"
    );

    private final VehicleRepository vehicleRepository;
    private final BrandRepository brandRepository;
    private final VehicleImageRepository vehicleImageRepository;
    private final VehicleImageService vehicleImageService;
    private final OfferRepository offerRepository;
    private final EnquiryRepository enquiryRepository;
    private final TestRideRepository testRideRepository;

    public VehicleServiceImpl(
            VehicleRepository vehicleRepository,
            BrandRepository brandRepository,
            VehicleImageRepository vehicleImageRepository,
            VehicleImageService vehicleImageService,
            OfferRepository offerRepository,
            EnquiryRepository enquiryRepository,
            TestRideRepository testRideRepository) {

        this.vehicleRepository = vehicleRepository;
        this.brandRepository = brandRepository;
        this.vehicleImageRepository = vehicleImageRepository;
        this.vehicleImageService = vehicleImageService;
        this.offerRepository = offerRepository;
        this.enquiryRepository = enquiryRepository;
        this.testRideRepository = testRideRepository;
    }

    @Override
    public VehicleResponse createVehicle(VehicleRequest request) {

        Brand brand = brandRepository.findById(request.getBrandId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Brand not found with id: " + request.getBrandId()
                        ));

        Vehicle vehicle = new Vehicle();

        mapRequestToEntity(request, vehicle, brand);

        Vehicle savedVehicle = vehicleRepository.save(vehicle);

        return mapToResponse(savedVehicle);
    }

    @Override
    @Transactional(readOnly = true)
    public List<VehicleResponse> getAllVehicles() {

        return mapToResponseList(vehicleRepository.findAll());
    }

    @Override
    @Transactional(readOnly = true)
    public VehiclePageResponse getAllVehicles(
            int page,
            int size,
            String sortBy,
            String sortDir) {

        Pageable pageable = buildPageable(page, size, sortBy, sortDir);
        Page<Vehicle> vehiclePage = vehicleRepository.findAll(pageable);

        return mapToPageResponse(vehiclePage);
    }

    @Override
    @Transactional(readOnly = true)
    public VehicleResponse getVehicleById(Long id) {

        Vehicle vehicle = vehicleRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Vehicle not found with id: " + id
                        ));

        return mapToResponse(vehicle);
    }

    @Override
    @Transactional(readOnly = true)
    public List<VehicleResponse> searchVehicles(String keyword) {

        if (keyword == null || keyword.trim().isEmpty()) {
            throw new IllegalArgumentException(
                    "Search keyword cannot be empty"
            );
        }

        String searchKeyword = keyword.trim();

        return mapToResponseList(
                vehicleRepository
                        .findByNameContainingIgnoreCaseOrModelContainingIgnoreCaseOrVariantContainingIgnoreCase(
                                searchKeyword,
                                searchKeyword,
                                searchKeyword
                        )
        );
    }

    @Override
    @Transactional(readOnly = true)
    public VehiclePageResponse searchVehicles(
            String keyword,
            int page,
            int size,
            String sortBy,
            String sortDir) {

        if (keyword == null || keyword.trim().isEmpty()) {
            throw new IllegalArgumentException(
                    "Search keyword cannot be empty"
            );
        }

        Pageable pageable = buildPageable(page, size, sortBy, sortDir);
        String searchKeyword = keyword.trim();

        Page<Vehicle> vehiclePage = vehicleRepository
                .findByNameContainingIgnoreCaseOrModelContainingIgnoreCaseOrVariantContainingIgnoreCase(
                        searchKeyword,
                        searchKeyword,
                        searchKeyword,
                        pageable
                );

        return mapToPageResponse(vehiclePage);
    }

    @Override
    @Transactional(readOnly = true)
    public List<VehicleResponse> getVehiclesByType(
            VehicleType vehicleType) {

        return mapToResponseList(vehicleRepository.findByVehicleType(vehicleType));
    }

    @Override
    @Transactional(readOnly = true)
    public List<VehicleResponse> getAvailableVehicles() {

        return mapToResponseList(vehicleRepository.findByAvailableTrue());
    }

    @Override
    @Transactional(readOnly = true)
    public List<VehicleResponse> getFeaturedVehicles() {

        return mapToResponseList(vehicleRepository.findByFeaturedTrue());
    }

    @Override
    @Transactional(readOnly = true)
    public List<VehicleResponse> getVehiclesByBrand(Long brandId) {

        return mapToResponseList(vehicleRepository.findByBrandId(brandId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<VehicleImageResponse> getVehicleImages(Long vehicleId) {
        return vehicleImageService.getVehicleImages(vehicleId);
    }

    @Override
    public VehicleImageResponse addVehicleImage(
            Long vehicleId,
            VehicleImageRequest request) {
        return vehicleImageService.addImage(vehicleId, request);
    }

    @Override
    public void deleteVehicleImage(
            Long vehicleId,
            Long imageId) {
        vehicleImageService.deleteImage(vehicleId, imageId);
    }

    @Override
    @Transactional(readOnly = true)
    public VehiclePageResponse filterVehicles(
            String keyword,
            Long brandId,
            VehicleType vehicleType,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean available,
            Boolean featured,
            String fuelType,
            String category,
            String model,
            int page,
            int size,
            String sortBy,
            String sortDir) {

        if (minPrice != null
                && minPrice.compareTo(BigDecimal.ZERO) < 0) {

            throw new IllegalArgumentException(
                    "Minimum price cannot be negative"
            );
        }

        if (maxPrice != null
                && maxPrice.compareTo(BigDecimal.ZERO) < 0) {

            throw new IllegalArgumentException(
                    "Maximum price cannot be negative"
            );
        }

        if (minPrice != null
                && maxPrice != null
                && minPrice.compareTo(maxPrice) > 0) {

            throw new IllegalArgumentException(
                    "Minimum price cannot be greater than maximum price"
            );
        }

        Pageable pageable = buildPageable(page, size, sortBy, sortDir);

        var specification = VehicleSpecification.filterVehicles(
                keyword,
                brandId,
                vehicleType,
                minPrice,
                maxPrice,
                available,
                featured,
                fuelType,
                category,
                model
        );

        Page<Vehicle> vehiclePage = vehicleRepository
                .findAll(specification, pageable);

        return mapToPageResponse(vehiclePage);
    }

    @Override
    public VehicleResponse updateVehicle(
            Long id,
            VehicleRequest request) {

        Vehicle vehicle = vehicleRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Vehicle not found with id: " + id
                        ));

        Brand brand = brandRepository.findById(request.getBrandId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Brand not found with id: " + request.getBrandId()
                        ));

        mapRequestToEntity(request, vehicle, brand);

        Vehicle updatedVehicle = vehicleRepository.save(vehicle);

        return mapToResponse(updatedVehicle);
    }

    @Override
    public void deleteVehicle(Long id) {

        Vehicle vehicle = vehicleRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Vehicle not found with id: " + id
                        ));

        if (!enquiryRepository.findByVehicleId(id).isEmpty()
                || !testRideRepository.findByVehicleId(id).isEmpty()) {
            throw new IllegalStateException(
                    "Cannot delete vehicle with existing enquiries or test rides. Mark it unavailable instead."
            );
        }

        List<Offer> offers = offerRepository.findByVehicleId(id);
        if (!offers.isEmpty()) {
            offerRepository.deleteAll(offers);
        }

        List<VehicleImage> images = vehicleImageRepository.findByVehicleIdOrderByDisplayOrderAsc(id);
        for (VehicleImage image : images) {
            vehicleImageService.deleteImage(id, image.getId());
        }

        vehicleRepository.delete(vehicle);
    }

    private Pageable buildPageable(int page, int size, String sortBy, String sortDir) {
        if (page < 0) {
            throw new IllegalArgumentException("Page number cannot be negative");
        }
        if (size <= 0) {
            throw new IllegalArgumentException("Page size must be greater than 0");
        }
        if (size > 100) {
            throw new IllegalArgumentException("Page size cannot exceed 100");
        }
        if (!ALLOWED_SORT_FIELDS.contains(sortBy)) {
            throw new IllegalArgumentException("Invalid sort field: " + sortBy);
        }
        if (!sortDir.equalsIgnoreCase("asc") && !sortDir.equalsIgnoreCase("desc")) {
            throw new IllegalArgumentException("Invalid sort direction: " + sortDir);
        }

        Sort sort = sortDir.equalsIgnoreCase("desc")
                ? Sort.by(sortBy).descending()
                : Sort.by(sortBy).ascending();
        return PageRequest.of(page, size, sort);
    }

    private VehiclePageResponse mapToPageResponse(Page<Vehicle> vehiclePage) {
        VehiclePageResponse response = new VehiclePageResponse();
        response.setContent(mapToResponseList(vehiclePage.getContent()));
        response.setPage(vehiclePage.getNumber());
        response.setSize(vehiclePage.getSize());
        response.setTotalElements(vehiclePage.getTotalElements());
        response.setTotalPages(vehiclePage.getTotalPages());
        response.setFirst(vehiclePage.isFirst());
        response.setLast(vehiclePage.isLast());
        return response;
    }

    private List<VehicleResponse> mapToResponseList(List<Vehicle> vehicles) {
        if (vehicles.isEmpty()) {
            return Collections.emptyList();
        }
        List<Long> vehicleIds = vehicles.stream().map(Vehicle::getId).toList();
        Map<Long, List<VehicleImage>> imagesByVehicle = vehicleImageRepository
                .findByVehicleIdInOrderByDisplayOrderAsc(vehicleIds)
                .stream()
                .collect(Collectors.groupingBy(img -> img.getVehicle().getId()));

        return vehicles.stream()
                .map(v -> mapToResponse(v, imagesByVehicle.getOrDefault(v.getId(), Collections.emptyList())))
                .toList();
    }

    private void mapRequestToEntity(
            VehicleRequest request,
            Vehicle vehicle,
            Brand brand) {

        vehicle.setBrand(brand);
        vehicle.setName(request.getName());
        vehicle.setModel(request.getModel());
        vehicle.setVariant(request.getVariant());
        vehicle.setVehicleType(request.getVehicleType());
        vehicle.setPrice(request.getPrice());
        vehicle.setEngineCc(request.getEngineCc());
        vehicle.setMileage(request.getMileage());
        vehicle.setFuelType(request.getFuelType());
        vehicle.setTransmission(request.getTransmission());
        vehicle.setColor(request.getColor());
        vehicle.setDescription(request.getDescription());
        vehicle.setCategory(request.getCategory());
        vehicle.setFeaturesJson(request.getFeaturesJson());
        vehicle.setSpecificationsJson(request.getSpecificationsJson());

        vehicle.setFeatured(
                request.getFeatured() != null
                        ? request.getFeatured()
                        : false
        );

        vehicle.setAvailable(
                request.getAvailable() != null
                        ? request.getAvailable()
                        : true
        );

        vehicle.setRegistrationYear(request.getRegistrationYear());
        vehicle.setOwnerCount(request.getOwnerCount());
        vehicle.setKilometersDriven(request.getKilometersDriven());
        vehicle.setCondition(request.getCondition());
        vehicle.setRegistrationNumber(request.getRegistrationNumber());
        vehicle.setInsuranceValidUntil(request.getInsuranceValidUntil());
    }

    private VehicleImageResponse mapImageToResponse(
            VehicleImage image) {

        VehicleImageResponse response =
                new VehicleImageResponse();

        response.setId(image.getId());
        response.setImageUrl(image.getImageUrl());
        response.setAltText(image.getAltText());
        response.setDisplayOrder(image.getDisplayOrder());

        return response;
    }

    private VehicleResponse mapToResponse(Vehicle vehicle) {
        List<VehicleImage> imageEntities = vehicleImageRepository
                .findByVehicleIdOrderByDisplayOrderAsc(vehicle.getId());
        return mapToResponse(vehicle, imageEntities);
    }

    private VehicleResponse mapToResponse(Vehicle vehicle, List<VehicleImage> imageEntities) {

        VehicleResponse response = new VehicleResponse();

        response.setId(vehicle.getId());

        response.setBrandId(vehicle.getBrand().getId());
        response.setBrandName(vehicle.getBrand().getName());

        response.setName(vehicle.getName());
        response.setModel(vehicle.getModel());
        response.setVariant(vehicle.getVariant());
        response.setVehicleType(vehicle.getVehicleType());

        // Smart Category Fallback
        String cat = vehicle.getCategory();
        if (cat == null || cat.trim().isEmpty()) {
            String fuel = vehicle.getFuelType() != null ? vehicle.getFuelType().toUpperCase() : "";
            String name = vehicle.getName() != null ? vehicle.getName().toUpperCase() : "";
            if (fuel.contains("ELECTRIC") || fuel.contains("EV") || name.contains("EV") || name.contains("ELECTRIC")) {
                cat = "ELECTRIC";
            } else if (name.contains("GIXXER") || name.contains("STROM") || name.contains("HAYABUSA") || name.contains("KATANA") || name.contains("INTRUDER") || name.contains("BIKE")) {
                cat = "BIKE";
            } else {
                cat = "SCOOTER";
            }
        }
        response.setCategory(cat);
        response.setFeaturesJson(vehicle.getFeaturesJson());
        response.setSpecificationsJson(vehicle.getSpecificationsJson());

        response.setPrice(vehicle.getPrice());
        response.setEngineCc(vehicle.getEngineCc());
        response.setMileage(vehicle.getMileage());
        response.setFuelType(vehicle.getFuelType());
        response.setTransmission(vehicle.getTransmission());
        response.setColor(vehicle.getColor());
        response.setDescription(vehicle.getDescription());

        response.setFeatured(vehicle.getFeatured());
        response.setAvailable(vehicle.getAvailable());

        response.setRegistrationYear(vehicle.getRegistrationYear());
        response.setOwnerCount(vehicle.getOwnerCount());
        response.setKilometersDriven(vehicle.getKilometersDriven());
        response.setCondition(vehicle.getCondition());
        response.setRegistrationNumber(vehicle.getRegistrationNumber());
        response.setInsuranceValidUntil(vehicle.getInsuranceValidUntil());

        List<VehicleImageResponse> imageResponses = imageEntities.stream()
                .map(this::mapImageToResponse)
                .toList();

        response.setImages(imageResponses);

        response.setCreatedAt(vehicle.getCreatedAt());
        response.setUpdatedAt(vehicle.getUpdatedAt());

        return response;
    }
}