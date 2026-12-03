package com.showroom.showroom_backend.repository;

import com.showroom.showroom_backend.entity.Vehicle;
import com.showroom.showroom_backend.entity.VehicleType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface VehicleRepository
        extends JpaRepository<Vehicle, Long>,
        JpaSpecificationExecutor<Vehicle>  {

    @Override
    @EntityGraph(attributePaths = {"brand"})
    List<Vehicle> findAll();

    @Override
    @EntityGraph(attributePaths = {"brand"})
    Page<Vehicle> findAll(Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"brand"})
    Page<Vehicle> findAll(Specification<Vehicle> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"brand"})
    Optional<Vehicle> findById(Long id);

    @EntityGraph(attributePaths = {"brand"})
    List<Vehicle> findByVehicleType(VehicleType vehicleType);

    @EntityGraph(attributePaths = {"brand"})
    List<Vehicle> findByAvailableTrue();

    @EntityGraph(attributePaths = {"brand"})
    List<Vehicle> findByFeaturedTrue();

    @EntityGraph(attributePaths = {"brand"})
    List<Vehicle> findByBrandId(Long brandId);

    @EntityGraph(attributePaths = {"brand"})
    List<Vehicle> findByNameContainingIgnoreCaseOrModelContainingIgnoreCaseOrVariantContainingIgnoreCase(
            String name,
            String model,
            String variant
    );

    @EntityGraph(attributePaths = {"brand"})
    Page<Vehicle> findByNameContainingIgnoreCaseOrModelContainingIgnoreCaseOrVariantContainingIgnoreCase(
            String name,
            String model,
            String variant,
            Pageable pageable
    );
}