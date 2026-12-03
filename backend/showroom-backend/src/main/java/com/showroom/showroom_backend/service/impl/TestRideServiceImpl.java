package com.showroom.showroom_backend.service.impl;

import com.showroom.showroom_backend.dto.testride.TestRideRequest;
import com.showroom.showroom_backend.dto.testride.TestRideResponse;
import com.showroom.showroom_backend.entity.TestRide;
import com.showroom.showroom_backend.entity.Vehicle;
import com.showroom.showroom_backend.exception.ResourceNotFoundException;
import com.showroom.showroom_backend.repository.TestRideRepository;
import com.showroom.showroom_backend.repository.VehicleRepository;
import com.showroom.showroom_backend.service.TestRideService;
import com.showroom.showroom_backend.service.NotificationService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class TestRideServiceImpl implements TestRideService {

    private final TestRideRepository testRideRepository;
    private final VehicleRepository vehicleRepository;
    private final NotificationService notificationService;

    public TestRideServiceImpl(
            TestRideRepository testRideRepository,
            VehicleRepository vehicleRepository,
            NotificationService notificationService) {

        this.testRideRepository = testRideRepository;
        this.vehicleRepository = vehicleRepository;
        this.notificationService = notificationService;
    }

    @Override
    public TestRideResponse createTestRide(TestRideRequest request) {

        Vehicle vehicle = vehicleRepository.findById(request.getVehicleId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Vehicle not found with id: "
                                        + request.getVehicleId()
                        )
                );

        TestRide testRide = new TestRide();

        testRide.setVehicle(vehicle);
        testRide.setCustomerName(request.getCustomerName());
        testRide.setEmail(request.getEmail());
        testRide.setPhone(request.getPhone());
        testRide.setPreferredDate(request.getPreferredDate());
        testRide.setPreferredTime(request.getPreferredTime());
        testRide.setMessage(request.getMessage());

        // New test ride always starts as PENDING
        testRide.setStatus("PENDING");

        TestRide savedTestRide = testRideRepository.save(testRide);
        TestRideResponse response = mapToResponse(savedTestRide);

        try {
            notificationService.notifyAdminNewTestRide(savedTestRide);
        } catch (Exception e) {
            // Ignore notification failure
        }

        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public List<TestRideResponse> getAllTestRides() {

        return testRideRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public TestRideResponse getTestRideById(Long id) {

        TestRide testRide = testRideRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Test ride not found with id: " + id
                        )
                );

        return mapToResponse(testRide);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TestRideResponse> getTestRidesByVehicle(
            Long vehicleId) {

        if (!vehicleRepository.existsById(vehicleId)) {
            throw new ResourceNotFoundException(
                    "Vehicle not found with id: " + vehicleId
            );
        }

        return testRideRepository.findByVehicleId(vehicleId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<TestRideResponse> getTestRidesByStatus(
            String status) {

        return testRideRepository.findByStatus(status)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public TestRideResponse updateTestRide(
            Long id,
            TestRideRequest request) {

        TestRide testRide = testRideRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Test ride not found with id: " + id
                        )
                );

        Vehicle vehicle = vehicleRepository.findById(
                request.getVehicleId()
        ).orElseThrow(() ->
                new ResourceNotFoundException(
                        "Vehicle not found with id: "
                                + request.getVehicleId()
                )
        );

        String oldStatus = testRide.getStatus();
        testRide.setVehicle(vehicle);
        testRide.setCustomerName(request.getCustomerName());
        testRide.setEmail(request.getEmail());
        testRide.setPhone(request.getPhone());
        testRide.setPreferredDate(request.getPreferredDate());
        testRide.setPreferredTime(request.getPreferredTime());
        testRide.setMessage(request.getMessage());
        String newStatus = request.getStatus();
        if (newStatus != null && !newStatus.isBlank()) {
            testRide.setStatus(newStatus);
        }

        TestRide updatedTestRide = testRideRepository.save(testRide);
        TestRideResponse response = mapToResponse(updatedTestRide);

        if (newStatus != null && !newStatus.equalsIgnoreCase(oldStatus)) {
            try {
                notificationService.notifyCustomerTestRideStatus(updatedTestRide, oldStatus, newStatus);
            } catch (Exception e) {
                // Ignore notification failure
            }
        }

        return response;
    }

    @Override
    public void deleteTestRide(Long id) {

        TestRide testRide = testRideRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Test ride not found with id: " + id
                        )
                );

        testRideRepository.delete(testRide);
    }

    private TestRideResponse mapToResponse(
            TestRide testRide) {

        return new TestRideResponse(
                testRide.getId(),
                testRide.getVehicle().getId(),
                testRide.getVehicle().getName(),
                testRide.getCustomerName(),
                testRide.getEmail(),
                testRide.getPhone(),
                testRide.getPreferredDate(),
                testRide.getPreferredTime(),
                testRide.getStatus(),
                testRide.getMessage(),
                testRide.getCreatedAt(),
                testRide.getUpdatedAt()
        );
    }
}