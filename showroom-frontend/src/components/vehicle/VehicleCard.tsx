import { getImageUrl } from "../../utils/imageUtils";
import { Link } from "react-router-dom";
import { ArrowRight, Bike, Palette } from "lucide-react";

import type { Vehicle } from "../../types/vehicle";

interface VehicleCardProps {
  vehicle: Vehicle;
  showColors?: boolean;
}

const VehicleCard = ({ vehicle, showColors = false }: VehicleCardProps) => {
  const imageUrl =
    vehicle.primaryImageUrl || vehicle.images?.[0]?.imageUrl;

  const detailUrl = `/vehicles/${vehicle.id}`;

  const availableColors = vehicle.color
    ? vehicle.color.split(",").map((c) => c.trim()).filter(Boolean)
    : [];

  return (
    <article className="vehicle-card">
      <Link to={detailUrl} className="vehicle-card-image-link">
        <div className="vehicle-card-image">
          {imageUrl ? (
            <img
              src={getImageUrl(imageUrl)}
              alt={`${vehicle.brandName} ${vehicle.name}`}
            />
          ) : (
            <div className="vehicle-image-placeholder">
              <Bike size={48} />
            </div>
          )}

          <span className="vehicle-type-badge">
            {vehicle.vehicleType === "NEW"
              ? "NEW"
              : "PRE-OWNED"}
          </span>
        </div>
      </Link>

      <div className="vehicle-card-content">
        <span className="vehicle-brand">
          {vehicle.brandName}
        </span>

        <h3>
          <Link to={detailUrl} className="vehicle-card-title-link">
            {vehicle.name}
          </Link>
        </h3>

        <p className="vehicle-model">
          {vehicle.model}

          {vehicle.variant && (
            <> • {vehicle.variant}</>
          )}
        </p>

        <div className="vehicle-specs">
          {vehicle.engineCc && (
            <span>{vehicle.engineCc} cc</span>
          )}

          {vehicle.mileage && (
            <span>{vehicle.mileage} km/l</span>
          )}

          {vehicle.fuelType && (
            <span>{vehicle.fuelType}</span>
          )}
        </div>

        {/* AVAILABLE COLORS BADGES */}
        {showColors && availableColors.length > 0 && (
          <div style={{ marginTop: "10px", marginBottom: "12px", display: "flex", flexWrap: "wrap", gap: "4px", alignItems: "center" }}>
            <Palette size={13} color="#2563eb" style={{ marginRight: "2px" }} />
            <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#475569" }}>
              {availableColors.length} Colors:
            </span>
            {availableColors.slice(0, 3).map((col, idx) => (
              <span
                key={idx}
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 600,
                  background: "#f1f5f9",
                  color: "#1e293b",
                  padding: "2px 8px",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                }}
              >
                {col}
              </span>
            ))}
            {availableColors.length > 3 && (
              <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#2563eb" }}>
                +{availableColors.length - 3} more
              </span>
            )}
          </div>
        )}

        <div className="vehicle-card-bottom">
          <strong>
            ₹{Number(vehicle.price).toLocaleString("en-IN")}
          </strong>

          <Link
            to={detailUrl}
            className="vehicle-view-btn"
          >
            View Details
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
};

export default VehicleCard;
