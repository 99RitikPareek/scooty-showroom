package com.showroom.showroom_backend.specification;

import com.showroom.showroom_backend.entity.Vehicle;
import com.showroom.showroom_backend.entity.VehicleType;

import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;

import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class VehicleSpecification {

    private VehicleSpecification() {
    }

    public static Specification<Vehicle> filterVehicles(
            String keyword,
            Long brandId,
            VehicleType vehicleType,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean available,
            Boolean featured,
            String fuelType,
            String category,
            String model) {

        return (root, query, criteriaBuilder) -> {

            List<Predicate> predicates = new ArrayList<>();

            // Keyword search
            if (keyword != null && !keyword.trim().isEmpty()) {

                String searchKeyword =
                        "%" + keyword.trim().toLowerCase() + "%";

                Predicate namePredicate =
                        criteriaBuilder.like(
                                criteriaBuilder.lower(root.get("name")),
                                searchKeyword
                        );

                Predicate modelPredicate =
                        criteriaBuilder.like(
                                criteriaBuilder.lower(root.get("model")),
                                searchKeyword
                        );

                Predicate variantPredicate =
                        criteriaBuilder.like(
                                criteriaBuilder.lower(root.get("variant")),
                                searchKeyword
                        );

                Predicate brandPredicate =
                        criteriaBuilder.like(
                                criteriaBuilder.lower(root.get("brand").get("name")),
                                searchKeyword
                        );

                predicates.add(
                        criteriaBuilder.or(
                                namePredicate,
                                modelPredicate,
                                variantPredicate,
                                brandPredicate
                        )
                );
            }

            // Brand filter
            if (brandId != null) {

                predicates.add(
                        criteriaBuilder.equal(
                                root.get("brand").get("id"),
                                brandId
                        )
                );
            }

            // Vehicle type filter
            if (vehicleType != null) {

                predicates.add(
                        criteriaBuilder.equal(
                                root.get("vehicleType"),
                                vehicleType
                        )
                );
            }

            // Minimum price
            if (minPrice != null) {

                predicates.add(
                        criteriaBuilder.greaterThanOrEqualTo(
                                root.get("price"),
                                minPrice
                        )
                );
            }

            // Maximum price
            if (maxPrice != null) {

                predicates.add(
                        criteriaBuilder.lessThanOrEqualTo(
                                root.get("price"),
                                maxPrice
                        )
                );
            }

            // Available filter
            if (available != null) {

                predicates.add(
                        criteriaBuilder.equal(
                                root.get("available"),
                                available
                        )
                );
            }

            // Featured filter
            if (featured != null) {

                predicates.add(
                        criteriaBuilder.equal(
                                root.get("featured"),
                                featured
                        )
                );
            }

            // Fuel type filter
            if (fuelType != null && !fuelType.trim().isEmpty()) {

                predicates.add(
                        criteriaBuilder.equal(
                                criteriaBuilder.lower(
                                        root.get("fuelType")
                                ),
                                fuelType.trim().toLowerCase()
                        )
                );
            }

            
            // Category filter (matches VehicleServiceImpl smart category fallback)
            if (category != null && !category.trim().isEmpty()) {
                String catUpper = category.trim().toUpperCase();
                Expression<String> storedCategory = criteriaBuilder.upper(
                        criteriaBuilder.trim(criteriaBuilder.coalesce(root.get("category"), ""))
                );
                Predicate isBlankCategory = criteriaBuilder.equal(storedCategory, "");

                Expression<String> fuelUpper = criteriaBuilder.upper(
                        criteriaBuilder.coalesce(root.get("fuelType"), "")
                );
                Expression<String> nameUpper = criteriaBuilder.upper(
                        criteriaBuilder.coalesce(root.get("name"), "")
                );

                Predicate isEvHeuristic = criteriaBuilder.or(
                        criteriaBuilder.like(fuelUpper, "%ELECTRIC%"),
                        criteriaBuilder.like(fuelUpper, "%EV%"),
                        criteriaBuilder.like(nameUpper, "%EV%"),
                        criteriaBuilder.like(nameUpper, "%ELECTRIC%")
                );

                Predicate isBikeHeuristic = criteriaBuilder.or(
                        criteriaBuilder.like(nameUpper, "%GIXXER%"),
                        criteriaBuilder.like(nameUpper, "%STROM%"),
                        criteriaBuilder.like(nameUpper, "%HAYABUSA%"),
                        criteriaBuilder.like(nameUpper, "%KATANA%"),
                        criteriaBuilder.like(nameUpper, "%INTRUDER%"),
                        criteriaBuilder.like(nameUpper, "%BIKE%")
                );

                if ("ELECTRIC".equals(catUpper) || "EV".equals(catUpper)) {
                    Predicate explicitEv = criteriaBuilder.or(
                            criteriaBuilder.equal(storedCategory, "ELECTRIC"),
                            criteriaBuilder.equal(storedCategory, "EV")
                    );
                    predicates.add(criteriaBuilder.or(explicitEv, criteriaBuilder.and(isBlankCategory, isEvHeuristic)));
                } else if ("BIKE".equals(catUpper)) {
                    Predicate explicitBike = criteriaBuilder.equal(storedCategory, "BIKE");
                    predicates.add(criteriaBuilder.or(
                            explicitBike,
                            criteriaBuilder.and(
                                    isBlankCategory,
                                    criteriaBuilder.not(isEvHeuristic),
                                    isBikeHeuristic
                            )
                    ));
                } else if ("SCOOTER".equals(catUpper) || "SCOOTY".equals(catUpper)) {
                    Predicate explicitScooter = criteriaBuilder.or(
                            criteriaBuilder.equal(storedCategory, "SCOOTER"),
                            criteriaBuilder.equal(storedCategory, "SCOOTY")
                    );
                    predicates.add(criteriaBuilder.or(
                            explicitScooter,
                            criteriaBuilder.and(
                                    isBlankCategory,
                                    criteriaBuilder.not(isEvHeuristic),
                                    criteriaBuilder.not(isBikeHeuristic)
                            )
                    ));
                } else {
                    predicates.add(criteriaBuilder.equal(storedCategory, catUpper));
                }
            }

            
            // Model filter
            if (model != null && !model.trim().isEmpty()) {
                String mLower = "%" + model.trim().toLowerCase() + "%";
                Predicate nameMatch = criteriaBuilder.like(criteriaBuilder.lower(root.get("name")), mLower);
                Predicate modelMatch = criteriaBuilder.like(criteriaBuilder.lower(root.get("model")), mLower);
                Predicate variantMatch = criteriaBuilder.like(criteriaBuilder.lower(root.get("variant")), mLower);
                predicates.add(criteriaBuilder.or(nameMatch, modelMatch, variantMatch));
            }

            return criteriaBuilder.and(
                    predicates.toArray(new Predicate[0])
            );
        };
    }
}