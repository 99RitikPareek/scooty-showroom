import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Bike,
  Gauge,
  Fuel,
  CalendarDays,
  AlertCircle,
  CheckCircle2,
  IndianRupee,
  MessageSquare,
  ShieldCheck,
  Zap,
  Sparkles,
  Navigation,
  Lock,
  Layers,
  FileText,
  RotateCw,
  Palette,
  Play,
  Pause,
  } from "lucide-react";

import VehicleSkeleton from "../../components/vehicle/VehicleSkeleton";
import vehicleService from "../../services/vehicleService";
import { getImageUrl } from "../../utils/imageUtils";
import type { Vehicle } from "../../types/vehicle";
import { generateVehicleBrochure } from "../../utils/brochureGenerator";
import { getShowroomDisplayName, getShowroomUpperName } from "../../utils/branding";
import { ChevronDown, ChevronUp, Download } from "lucide-react";

interface CustomFeatureItem {
  title: string;
  description: string;
  imageUrl?: string;
}

const VehicleDetailsPage = () => {
  const { id } = useParams<{ id: string }>();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"highlights" | "specs">("highlights");



  // 360 Viewer state
  const [currentAngleIndex, setCurrentAngleIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartX, setDragStartX] = useState(0);
  const [isAutoSpinning, setIsAutoSpinning] = useState(false);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  // Dynamic Color 360 State
  const [activeColorGroupName, setActiveColorGroupName] = useState<string | null>(null);
  const [openCategoryMap, setOpenCategoryMap] = useState<Record<string, boolean>>({});

  const toggleCategory = (cat: string) => {
    setOpenCategoryMap(prev => ({ ...prev, [cat]: prev[cat] === false }));
  };

  // Group images dynamically by Color Name
  interface ColorGroup {
    colorName: string;
    swatch: string;
    images: NonNullable<Vehicle['images']>;
  }

  const colorGroups: ColorGroup[] = [];
  const adminColors = vehicle?.color
    ? vehicle.color.split(",").map((c) => c.trim()).filter(Boolean)
    : [];

  if (vehicle) {

    const groupMap = new Map<string, NonNullable<Vehicle['images']>>();
    const allImages = vehicle.images || [];

    const expandColorName = (s: string) => {
      return s
        .toLowerCase()
        .replace(/\bmet\.?\b/gi, "metallic")
        .replace(/\bmat\.?\b/gi, "matte")
        .replace(/\bprl\.?\b/gi, "pearl")
        .replace(/\bno\.?\s*2\b/gi, "no2")
        .replace(/\bno\.?\s*1\b/gi, "no1");
    };

    const cleanStr = (s: string) => expandColorName(s).replace(/[^a-z0-9]/g, "");

    const genericWords = new Set(["metallic", "matte", "solid", "pearl", "dual", "tone", "met", "mat", "prl", "no2", "no1", "no"]);

    // Initialize groupMap for each official color
    adminColors.forEach((ac) => {
      groupMap.set(ac, []);
    });

    // Map each image to an official color using normalized comparison & abbreviation expansion
    allImages.forEach((img) => {
      const alt = (img.altText || "").trim();
      let matchedColor: string | null = null;

      let extractedColorName = alt;
      if (alt.includes("Color:")) {
        const parts = alt.split("|");
        const colorPart = parts.find((p) => p.includes("Color:"));
        if (colorPart) {
          extractedColorName = colorPart.replace("Color:", "").trim();
        }
      }

      const cleanAlt = cleanStr(extractedColorName);

      if (cleanAlt && adminColors.length > 0) {
        // 1. Exact normalized match after abbreviation expansion
        matchedColor = adminColors.find((ac) => cleanStr(ac) === cleanAlt) || null;

        // 2. Substring match
        if (!matchedColor) {
          matchedColor = adminColors.find(
            (ac) => cleanAlt.includes(cleanStr(ac)) || cleanStr(ac).includes(cleanAlt)
          ) || null;
        }

        // 3. Strict distinctive keyword matching (all non-generic words must match)
        if (!matchedColor) {
          matchedColor = adminColors.find((ac) => {
            const words = expandColorName(ac)
              .split(/[\s./,\-+]+/)
              .map((w) => w.replace(/[^a-z0-9]/g, ""))
              .filter((w) => w.length >= 3 && !genericWords.has(w));
            
            return words.length > 0 && words.every((w) => cleanAlt.includes(w));
          }) || null;
        }

        // 4. Loose distinctive keyword matching (at least one non-generic word matches)
        if (!matchedColor) {
          matchedColor = adminColors.find((ac) => {
            const words = expandColorName(ac)
              .split(/[\s./,\-+]+/)
              .map((w) => w.replace(/[^a-z0-9]/g, ""))
              .filter((w) => w.length >= 3 && !genericWords.has(w));
            
            return words.some((w) => cleanAlt.includes(w));
          }) || null;
        }
      }

      if (!matchedColor) {
        matchedColor = adminColors[0] || extractedColorName || "Standard Variant";
      }

      if (!groupMap.has(matchedColor)) {
        groupMap.set(matchedColor, []);
      }
      groupMap.get(matchedColor)!.push(img);
    });

    // If an official color group has no images mapped, use primary image instead of dumping all images
    groupMap.forEach((imgs, cName) => {
      if (imgs.length === 0 && allImages.length > 0) {
        const filtered = allImages.filter((img) => {
          const cleanA = cleanStr(img.altText || "");
          const words = expandColorName(cName)
            .split(/[\s./,\-+]+/)
            .map((w) => w.replace(/[^a-z0-9]/g, ""))
            .filter((w) => w.length >= 3 && !genericWords.has(w));
          return words.some((w) => cleanA.includes(w));
        });
        groupMap.set(cName, filtered.length > 0 ? filtered : [allImages[0]]);
      }
    });

    // 3. Build colorGroups list with swatches
    groupMap.forEach((imgs, colorName) => {
      // Sort images by angle
      imgs.sort((a, b) => {
        const getAngle = (alt?: string) => {
          if (!alt) return 0;
          const match = alt.match(/Angle:\s*(\d+)/i);
          return match ? parseInt(match[1], 10) : (a.displayOrder || 0);
        };
        return getAngle(a.altText || undefined) - getAngle(b.altText || undefined);
      });

      let swatch = "#3b82f6";
      const lower = colorName.toLowerCase();
      if (lower.includes("copper")) {
        if (lower.includes("white")) {
          swatch = "linear-gradient(135deg, #ffffff 50%, #ca6f3e 50%)";
        } else if (lower.includes("black")) {
          swatch = "linear-gradient(135deg, #111827 50%, #ca6f3e 50%)";
        } else if (lower.includes("blue") || lower.includes("stellar")) {
          swatch = "linear-gradient(135deg, #1e3a8a 50%, #ca6f3e 50%)";
        } else if (lower.includes("silver") || lower.includes("platinum")) {
          swatch = "linear-gradient(135deg, #9ca3af 50%, #ca6f3e 50%)";
        } else if (lower.includes("bronze")) {
          swatch = "linear-gradient(135deg, #6b3e1f 50%, #ca6f3e 50%)";
        } else {
          swatch = "#ca6f3e";
        }
      } else if (lower.includes("glacier") || (lower.includes("white") && lower.includes("oort"))) {
        swatch = "linear-gradient(135deg, #ffffff 50%, #4b5563 50%)";
      } else if (lower.includes("blue") && lower.includes("white")) {
        swatch = "linear-gradient(135deg, #ffffff 50%, #2563eb 50%)";
      } else if (lower.includes("red") && (lower.includes("gray") || lower.includes("grey"))) {
        swatch = "linear-gradient(135deg, #dc2626 50%, #4b5563 50%)";
      } else if (lower.includes("shadow green") || lower.includes("mat shadow")) {
        swatch = "#1e392a";
      } else if (lower.includes("orange")) {
        swatch = lower.includes("black") ? "linear-gradient(135deg, #ea580c 50%, #111827 50%)" : "#ea580c";
      } else if (lower.includes("aqua") || (lower.includes("silver") && lower.includes("blue"))) {
        swatch = "linear-gradient(135deg, #06b6d4 50%, #9ca3af 50%)";
      } else if (lower.includes("ice green") || lower.includes("solid ice")) {
        swatch = "#059669";
      } else if (lower.includes("beige")) {
        swatch = "#fef08a";
      } else if (lower.includes("bronze")) {
        swatch = "#78350f";
      } else if (lower.includes("black")) {
        swatch = "#111827";
      } else if (lower.includes("red") || lower.includes("bordeaux")) {
        swatch = "#dc2626";
      } else if (lower.includes("triton") || lower.includes("stellar") || lower.includes("blue")) {
        swatch = "#2563eb";
      } else if (lower.includes("white")) {
        swatch = "#ffffff";
      } else if (lower.includes("silver")) {
        swatch = "#9ca3af";
      } else if (lower.includes("grey") || lower.includes("gray")) {
        swatch = "#4b5563";
      }

      colorGroups.push({
        colorName,
        swatch,
        images: imgs,
      });
    });
  }

  const activeGroup =
    colorGroups.find((g) => g.colorName === activeColorGroupName) || colorGroups[0];

  const currentAngleImages = activeGroup ? activeGroup.images : vehicle?.images || [];

  // Auto 360 Spin Loop
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isAutoSpinning && currentAngleImages && currentAngleImages.length > 0) {
      interval = setInterval(() => {
        setCurrentAngleIndex((prev) => (prev + 1) % currentAngleImages.length);
      }, 1200);
    }
    return () => clearInterval(interval);
  }, [isAutoSpinning, currentAngleImages]);

  // Drag & Tilt handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStartX(e.clientX);
     // Switch to 360 view on drag
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging && vehicle?.images && vehicle.images.length > 1) {
      const deltaX = e.clientX - dragStartX;
      const threshold = 16;
      if (Math.abs(deltaX) > threshold) {
        const step = deltaX > 0 ? -1 : 1;
        const count = currentAngleImages.length;
        setCurrentAngleIndex((prev) => (prev + step + count) % count);
        setDragStartX(e.clientX);
      }
    } else if (!vehicle?.images || vehicle.images.length <= 1) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      const rotY = (x / (rect.width / 2)) * 14;
      const rotX = -(y / (rect.height / 2)) * 14;
      setTilt({ rotateX: rotX, rotateY: rotY });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length > 0) {
      setIsDragging(true);
      setDragStartX(e.touches[0].clientX);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isDragging && e.touches.length > 0 && vehicle?.images && vehicle.images.length > 1) {
      const deltaX = e.touches[0].clientX - dragStartX;
      const threshold = 16;
      if (Math.abs(deltaX) > threshold) {
        const step = deltaX > 0 ? -1 : 1;
        const count = currentAngleImages.length;
        setCurrentAngleIndex((prev) => (prev + step + count) % count);
        setDragStartX(e.touches[0].clientX);
      }
    }
  };

  useEffect(() => {
    const loadVehicle = async () => {
      if (!id) return;

      try {
        setLoading(true);
        setError("");

        const data = await vehicleService.getById(Number(id));
        setVehicle(data);

        const firstImage =
          data.primaryImageUrl || data.images?.[0]?.imageUrl || null;

        setSelectedImage(firstImage);
      } catch (err) {
        console.error("Failed to load vehicle details:", err);
        setError(
          "Unable to load vehicle details right now. Please try again later."
        );
      } finally {
        setLoading(false);
      }
    };

    loadVehicle();
  }, [id]);

  if (loading) {
    return (
      <main className="vehicle-details-page">
        <section className="section">
          <div className="container" style={{ maxWidth: "800px" }}>
            <VehicleSkeleton />
          </div>
        </section>
      </main>
    );
  }

  if (error || !vehicle) {
    return (
      <main className="vehicle-details-page">
        <section className="section">
          <div className="container">
            <div className="vehicle-state error-state">
              <AlertCircle size={48} />
              <h2>Vehicle Not Found</h2>
              <p>{error || "The requested vehicle details could not be found."}</p>
              <Link to="/vehicles" className="btn btn-primary">
                Back To All Vehicles
              </Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  const hasMultipleImages = Boolean(currentAngleImages && currentAngleImages.length > 1);
  
  const activeImageObj = hasMultipleImages
    ? currentAngleImages[currentAngleIndex % currentAngleImages.length]
    : currentAngleImages[0];

  const activeImage =
    activeImageObj?.imageUrl ||
    selectedImage ||
    vehicle?.primaryImageUrl ||
    vehicle?.images?.[0]?.imageUrl;

  const category = (vehicle.category || "").toUpperCase();
  const fuelTypeUpper = (vehicle.fuelType || "").toUpperCase();
  const isEV = category === "ELECTRIC" || fuelTypeUpper.includes("ELECTRIC") || fuelTypeUpper.includes("EV");
  const isBike = category === "BIKE" || vehicle.name.toUpperCase().includes("GIXXER") || vehicle.name.toUpperCase().includes("STROM");

  // Parse Admin Custom Features if present
  let customFeatures: CustomFeatureItem[] = [];
  if (vehicle.featuresJson) {
    try {
      const parsed = JSON.parse(vehicle.featuresJson);
      if (Array.isArray(parsed)) {
        customFeatures = parsed.filter(item => item && item.title);
      }
    } catch (e) {
      console.error("Failed to parse featuresJson:", e);
    }
  }

  const priceNum = Number(vehicle.price) || 0;

  const showroomName = getShowroomDisplayName(vehicle.brandName);
  const showroomUpper = getShowroomUpperName(vehicle.brandName);

  const whatsappMessage = encodeURIComponent(
    `Hello ${showroomName}! I am interested in ${vehicle.brandName} ${vehicle.name} (${vehicle.model || ''}). Please share best price offer and test ride availability.`
  );

  return (
    <main className="vehicle-details-page">

      {/* PAGE HERO */}
      <section className="page-hero">
        <div className="container">
          <span>{showroomUpper} • OFFICIAL SHOWROOM</span>
          <h1>
            {vehicle.brandName} {vehicle.name}
          </h1>

          {vehicle.model && (
            <p>
              {vehicle.model}
              {vehicle.variant ? ` • ${vehicle.variant}` : ""}
            </p>
          )}
        </div>
      </section>

      {/* DETAILS LAYOUT */}
      <section className="section">
        <div className="container">

          <div className="vehicle-details-layout">

            {/* GALLERY WITH 360 INTERACTIVE ROTATION */}
            <div className="vehicle-details-gallery">
              <div
                className={`vehicle-main-image v360-container ${isDragging ? "is-dragging" : ""}`}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseLeave}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleMouseUp}
                style={{
                  perspective: "1000px",
                  cursor: hasMultipleImages ? (isDragging ? "grabbing" : "grab") : "pointer",
                  userSelect: "none"
                }}
              >
                <div
                  className="v360-image-wrapper"
                  style={{
                    transform: `perspective(1000px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
                    transition: isDragging ? "none" : "transform 0.2s cubic-bezier(0.1, 0.9, 0.2, 1)",
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  {activeImage ? (
                    <img
                      src={getImageUrl(activeImage)}
                      alt={`${vehicle.brandName} ${vehicle.name}`}
                      draggable={false}
                    />
                  ) : (
                    <div className="vehicle-image-placeholder">
                      <Bike size={72} />
                      <span>Vehicle image unavailable</span>
                    </div>
                  )}
                </div>

                {/* 360 High Tech Overlay Badge */}
                <div className="v360-overlay-badge">
                  <RotateCw className={isAutoSpinning ? "spin-icon-anim" : ""} size={16} />
                  <span>360° Interactive View</span>
                  <span className="v360-hint">• Drag / Touch Move to Rotate</span>
                </div>

                <span className="vehicle-type-badge">
                  {vehicle.vehicleType === "NEW" ? "NEW" : "PRE-OWNED"}
                </span>

                {isEV && (
                  <span className="category-tag-badge ev-tag">
                    <Zap size={14} /> EV ELECTRIC
                  </span>
                )}
                {!isEV && isBike && (
                  <span className="category-tag-badge bike-tag">
                    🏍️ PERFORMANCE BIKE
                  </span>
                )}
                {!isEV && !isBike && (
                  <span className="category-tag-badge scooter-tag">
                    🛵 SUZUKI SCOOTY
                  </span>
                )}
              </div>

              {/* 360 INTERACTIVE CONTROLS BAR */}
              <div className="v360-controls-bar">
                <button
                  type="button"
                  className={`v360-spin-btn ${isAutoSpinning ? "active" : ""}`}
                  onClick={() => setIsAutoSpinning(!isAutoSpinning)}
                >
                  {isAutoSpinning ? <Pause size={16} /> : <Play size={16} />}
                  <span>{isAutoSpinning ? "Pause 360° Spin" : "Auto 360° Spin"}</span>
                </button>

                {hasMultipleImages && (
                  <div className="v360-angle-pills">
                    {currentAngleImages.map((image, index) => {
                      const angleDeg = Math.round((index / currentAngleImages.length) * 360);
                      const isCurrent = currentAngleIndex % currentAngleImages.length === index;
                      return (
                        <button
                          key={image.id || index}
                          type="button"
                          className={`v360-angle-pill ${isCurrent ? "active" : ""}`}
                          onClick={() => {
                            setCurrentAngleIndex(index);
                            setSelectedImage(image.imageUrl);
                          }}
                          title={`View angle ${angleDeg}°`}
                        >
                          {angleDeg}°
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* DYNAMIC MULTI-COLOR 360 PALETTE SELECTOR */}
              {colorGroups.length > 0 && (
                <div className="official-color-palette-card" style={{ background: "#ffffff", padding: "16px 20px", borderRadius: "14px", border: "1px solid #e2e8f0", boxShadow: "0 2px 10px rgba(0,0,0,0.04)", marginBottom: "20px" }}>
                  <div className="color-palette-header" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontWeight: 700, fontSize: "0.92rem", color: "#0f172a", marginBottom: "14px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <Palette size={18} color="#2563eb" />
                      <span>Available {vehicle.brandName || "Showroom"} Colors ({colorGroups.length})</span>
                    </div>
                    <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 500 }}>Click color circle to change view</span>
                  </div>
                  
                  <div className="color-swatches-grid" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
                    {colorGroups.map((group) => {
                      const isCurrent = activeGroup?.colorName === group.colorName;
                      return (
                        <button
                          key={group.colorName}
                          type="button"
                          onClick={() => {
                            setActiveColorGroupName(group.colorName);
                            setCurrentAngleIndex(0);
                          }}
                          title={group.colorName}
                          style={{
                            width: "34px",
                            height: "34px",
                            borderRadius: "50%",
                            padding: "2px",
                            cursor: "pointer",
                            background: "none",
                            border: isCurrent ? "3px solid #2563eb" : "2px solid #cbd5e1",
                            boxShadow: isCurrent ? "0 0 0 3px rgba(37, 99, 235, 0.25)" : "0 1px 3px rgba(0,0,0,0.1)",
                            transform: isCurrent ? "scale(1.15)" : "scale(1)",
                            transition: "all 0.15s ease",
                          }}
                        >
                          <span
                            style={{
                              display: "block",
                              width: "100%",
                              height: "100%",
                              borderRadius: "50%",
                              background: group.swatch,
                              border: "1px solid rgba(0,0,0,0.15)",
                              boxShadow: "inset 0 1px 2px rgba(255,255,255,0.4)",
                            }}
                          />
                        </button>
                      );
                    })}
                  </div>

                  {/* ACTIVE COLOR NAME DISPLAY BADGE */}
                  <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: "#eff6ff", color: "#1d4ed8", padding: "6px 14px", borderRadius: "20px", fontSize: "0.85rem", fontWeight: 700, border: "1px solid #bfdbfe" }}>
                    <span
                      style={{
                        width: "12px",
                        height: "12px",
                        borderRadius: "50%",
                        background: activeGroup?.swatch || "#2563eb",
                        border: "1px solid rgba(0,0,0,0.2)",
                        flexShrink: 0,
                      }}
                    />
                    <span>{activeGroup?.colorName || vehicle.color || "Standard Variant"}</span>
                  </div>
                </div>
              )}

              {currentAngleImages && currentAngleImages.length > 1 && (
                <div className="vehicle-thumbnail-grid">
                  {currentAngleImages.map((image, index) => (
                    <img
                      key={image.id}
                      src={getImageUrl(image.imageUrl)}
                      onClick={() => {
                        setSelectedImage(image.imageUrl);
                        setCurrentAngleIndex(index);
                      }}
                      style={{ cursor: "pointer" }}
                      className={
                        currentAngleIndex % currentAngleImages.length === index
                          ? "active-thumb"
                          : ""
                      }
                      alt={image.altText || `${vehicle.name} image`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* CONTENT & INFORMATION */}
            <div className="vehicle-details-content">

              <div className="vehicle-detail-heading">
                <span className="vehicle-brand">{vehicle.brandName}</span>
                <h2>
                  {vehicle.name} {vehicle.model && `${vehicle.model}`}
                </h2>
                {vehicle.variant && (
                  <p className="vehicle-variant">{vehicle.variant}</p>
                )}
              </div>

              {/* PRICE */}
              <div className="vehicle-detail-price-card">
                <div>
                  <span className="price-label">Ex-Showroom Price</span>
                  <strong className="price-value">
                    <IndianRupee size={24} />
                    {priceNum.toLocaleString("en-IN")}
                  </strong>
                </div>

                <div className="showroom-location-badge" style={{ background: '#f1f5f9', padding: '6px 12px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 600, color: '#475569' }}>
                  📍 Guna Showroom
                </div>
              </div>

              {/* AVAILABILITY STATUS */}
              <div className="vehicle-availability">
                {vehicle.available ? (
                  <>
                    <CheckCircle2 size={18} />
                    Ready For Delivery At Showroom
                  </>
                ) : (
                  <>
                    <AlertCircle size={18} />
                    Currently Out of Stock
                  </>
                )}
              </div>

              {/* QUICK SPECS ROW */}
              <div className="vehicle-specifications">
                {vehicle.engineCc && (
                  <div className="spec-item">
                    <Gauge size={22} />
                    <div>
                      <span>Engine</span>
                      <strong>{vehicle.engineCc} cc</strong>
                    </div>
                  </div>
                )}

                {vehicle.mileage && (
                  <div className="spec-item">
                    <Fuel size={22} />
                    <div>
                      <span>{isEV ? "Range" : "Mileage"}</span>
                      <strong>{vehicle.mileage} {isEV ? "km/charge" : "km/l"}</strong>
                    </div>
                  </div>
                )}

                {vehicle.fuelType && (
                  <div className="spec-item">
                    <Zap size={22} />
                    <div>
                      <span>Fuel Type</span>
                      <strong>{vehicle.fuelType}</strong>
                    </div>
                  </div>
                )}

                {vehicle.color && (
                  <div className="spec-item">
                    <div className="color-dot" style={{ background: activeGroup?.swatch || "#2563eb" }} />
                    <div>
                      <span>Selected Color</span>
                      <strong style={{ fontSize: "0.9rem", color: "#0f172a" }}>{activeGroup?.colorName || adminColors[0] || vehicle.color}</strong>
                      {adminColors.length > 1 && (
                        <span style={{ fontSize: "0.75rem", color: "#2563eb", fontWeight: 600, display: "block", marginTop: "2px" }}>
                          +{adminColors.length - 1} more showroom colors available
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* ACTION BUTTONS */}
              <div className="vehicle-detail-actions">
                <Link
                  to={`/test-ride/${vehicle.id}`}
                  className="btn btn-primary"
                >
                  <CalendarDays size={18} />
                  Book Free Test Ride
                </Link>

                <button
                  type="button"
                  onClick={() => generateVehicleBrochure(vehicle)}
                  className="btn"
                  style={{
                    background: "#dc2626",
                    color: "#ffffff",
                    border: "none",
                    fontWeight: 700,
                    gap: "8px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    padding: "12px 18px"
                  }}
                >
                  <Download size={18} />
                  Download Brochure (PDF)
                </button>

                <a
                  href={`https://wa.me/919425131697?text=${whatsappMessage}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn whatsapp-btn"
                >
                  <MessageSquare size={18} />
                  WhatsApp Inquiry
                </a>
              </div>

              <div className="showroom-assurance-box">
                <ShieldCheck size={20} />
                <span>100% Genuine {vehicle.brandName || "Showroom"} Warranty • Instant Spot Finance at Showroom</span>
              </div>

            </div>
          </div>

          {/* =========================================================
              OFFICIAL SUZUKI STYLE FEATURE SHOWCASE & SPECS TABS
             ========================================================= */}
          <div className="vehicle-feature-tabs-section">

            {/* TAB BUTTONS */}
            <div className="feature-tabs-bar">
              <button
                type="button"
                className={`tab-btn ${activeTab === "highlights" ? "active" : ""}`}
                onClick={() => setActiveTab("highlights")}
              >
                <Sparkles size={18} />
                Key Features & Highlights
              </button>

              <button
                type="button"
                className={`tab-btn ${activeTab === "specs" ? "active" : ""}`}
                onClick={() => setActiveTab("specs")}
              >
                <FileText size={18} />
                Technical Specifications
              </button>
            </div>

            {/* TAB CONTENT: HIGHLIGHTS */}
            {activeTab === "highlights" && (
              <div className="tab-content-panel">
                <h3>{customFeatures.length > 0 ? "Vehicle Specific Features" : "Key Highlights & Features"}</h3>

                {/* ADMIN CUSTOM FEATURES GRID */}
                {customFeatures.length > 0 ? (
                  <div className="category-features-grid">
                    {customFeatures.map((item, idx) => {
                      const text = ((item.title || "") + " " + (item.description || "")).toLowerCase();
                      let IconComponent = Sparkles;
                      let iconColor = "#2563eb";
                      let bgGradient = "linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)";

                      if (text.includes("engine") || text.includes("sep") || text.includes("eass") || text.includes("power") || text.includes("performance") || text.includes("motor") || text.includes("turbo")) {
                        IconComponent = Gauge;
                        iconColor = "#d97706";
                        bgGradient = "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)";
                      } else if (text.includes("console") || text.includes("bluetooth") || text.includes("navigation") || text.includes("tft") || text.includes("dashboard") || text.includes("connect") || text.includes("telekinetics") || text.includes("kiney")) {
                        IconComponent = Navigation;
                        iconColor = "#2563eb";
                        bgGradient = "linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)";
                      } else if (text.includes("storage") || text.includes("boot") || text.includes("usb") || text.includes("glovebox") || text.includes("rack") || text.includes("37l")) {
                        IconComponent = Layers;
                        iconColor = "#059669";
                        bgGradient = "linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)";
                      } else if (text.includes("abs") || text.includes("brake") || text.includes("lock") || text.includes("safety") || text.includes("stopping") || text.includes("hill") || text.includes("key")) {
                        IconComponent = ShieldCheck;
                        iconColor = "#dc2626";
                        bgGradient = "linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)";
                      } else if (text.includes("electric") || text.includes("ev") || text.includes("battery") || text.includes("charging") || text.includes("charge") || text.includes("lfp") || text.includes("regen") || text.includes("k-coast") || text.includes("zero emission")) {
                        IconComponent = Zap;
                        iconColor = "#16a34a";
                        bgGradient = "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)";
                      } else if (text.includes("foot") || text.includes("bodywork") || text.includes("styling") || text.includes("ergonomics") || text.includes("headlamp") || text.includes("led")) {
                        IconComponent = Sparkles;
                        iconColor = "#7c3aed";
                        bgGradient = "linear-gradient(135deg, #faf5ff 0%, #f3e8ff 100%)";
                      }

                      return (
                        <div key={idx} className="feature-highlight-card" style={{ background: "#ffffff", borderRadius: "16px", border: "1px solid #e2e8f0", padding: "24px", boxShadow: "0 4px 12px rgba(0,0,0,0.03)" }}>
                          <div style={{ width: "52px", height: "52px", borderRadius: "14px", background: bgGradient, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "16px", color: iconColor }}>
                            <IconComponent size={26} />
                          </div>
                          <h4 style={{ margin: "0 0 8px 0", fontSize: "1.08rem", color: "#0f172a", fontWeight: 700 }}>{item.title}</h4>
                          <p style={{ margin: 0, color: "#64748b", fontSize: "0.92rem", lineHeight: "1.6" }}>{item.description}</p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* DEFAULT CATEGORY FEATURES FALLBACK IF NO CUSTOM FEATURES FILLED BY ADMIN */
                  <div className="category-features-grid">
                    {!isEV && !isBike && (
                      <>
                        <div className="feature-highlight-card">
                          <div className="feature-card-icon"><Fuel size={24} /></div>
                          <h4>Suzuki Eco Performance (SEP)</h4>
                          <p>Advanced SEP engine technology delivers smooth acceleration while giving superior mileage up to {vehicle.mileage || 52} km/l.</p>
                        </div>
                        <div className="feature-highlight-card">
                          <div className="feature-card-icon"><Navigation size={24} /></div>
                          <h4>Bluetooth Digital Console</h4>
                          <p>Turn-by-turn navigation alerts, incoming call & SMS notifications right on your digital instrument cluster.</p>
                        </div>
                        <div className="feature-highlight-card">
                          <div className="feature-card-icon"><Layers size={24} /></div>
                          <h4>21.8L Large Storage</h4>
                          <p>Spacious underseat storage with convenient front rack & USB mobile charging socket for easy riding.</p>
                        </div>
                        <div className="feature-highlight-card">
                          <div className="feature-card-icon"><Lock size={24} /></div>
                          <h4>One-Push Central Locking</h4>
                          <p>Integrated central locking system with easy ignition start and secure shutter key protection.</p>
                        </div>
                      </>
                    )}

                    {!isEV && isBike && (
                      <>
                        <div className="feature-highlight-card">
                          <div className="feature-card-icon"><Gauge size={24} /></div>
                          <h4>Gixxer Performance SEP Engine</h4>
                          <p>Derived from Suzuki GSX-R racing heritage, offering powerful throttle response and high-speed stability.</p>
                        </div>
                        <div className="feature-highlight-card">
                          <div className="feature-card-icon"><ShieldCheck size={24} /></div>
                          <h4>Dual Channel ABS Brakes</h4>
                          <p>Advanced Anti-Lock Braking System with twin disc brakes for unmatched emergency stopping power and control.</p>
                        </div>
                        <div className="feature-highlight-card">
                          <div className="feature-card-icon"><Sparkles size={24} /></div>
                          <h4>Aerodynamic Sport Styling</h4>
                          <p>Aggressive LED headlamp, twin-muffler exhaust, and clip-on handlebars designed for sporty riding dynamics.</p>
                        </div>
                      </>
                    )}

                    {isEV && (
                      <>
                        <div className="feature-highlight-card ev-style">
                          <div className="feature-card-icon"><Zap size={24} /></div>
                          <h4>Zero Emission Eco Mobility</h4>
                          <p>100% Electric drivetrain delivering zero carbon emissions with whisper-quiet, smooth acceleration.</p>
                        </div>
                        <div className="feature-highlight-card ev-style">
                          <div className="feature-card-icon"><Sparkles size={24} /></div>
                          <h4>Fast Charge Battery System</h4>
                          <p>Advanced Lithium-Ion battery pack with fast-charging technology (0 to 80% in 60 mins).</p>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {vehicle.description && (
                  <div className="full-vehicle-description">
                    <h4>Description & Overview</h4>
                    <p>{vehicle.description}</p>

                    <div style={{ marginTop: "20px", paddingTop: "16px", borderTop: "1px solid #e2e8f0" }}>
                      <button
                        type="button"
                        onClick={() => generateVehicleBrochure(vehicle)}
                        style={{
                          background: "#dc2626",
                          color: "#ffffff",
                          border: "none",
                          padding: "12px 24px",
                          borderRadius: "8px",
                          fontWeight: 700,
                          fontSize: "0.92rem",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "10px",
                          boxShadow: "0 4px 12px rgba(220, 38, 38, 0.25)",
                          transition: "all 0.2s ease"
                        }}
                      >
                        <Download size={18} />
                        Download Official Vehicle Brochure (PDF)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: SPECS CATEGORIZED ACCORDIONS */}
            {activeTab === "specs" && (
              <div className="tab-content-panel">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px", flexWrap: "wrap", gap: "12px" }}>
                  <h3 style={{ margin: 0 }}>Technical Specifications</h3>
                  <button
                    type="button"
                    onClick={() => generateVehicleBrochure(vehicle)}
                    style={{ background: "#dc2626", color: "#ffffff", border: "none", padding: "10px 20px", borderRadius: "8px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
                  >
                    <Download size={16} />
                    Download Brochure (PDF)
                  </button>
                </div>

                {(() => {
                  interface SpecItem {
                    category?: string;
                    label?: string;
                    key?: string;
                    value?: string;
                  }

                  const categoriesMap = new Map<string, Array<{ label: string; value: string }>>();

                  if (vehicle.specificationsJson) {
                    try {
                      const p = JSON.parse(vehicle.specificationsJson);
                      if (Array.isArray(p)) {
                        p.forEach((item: SpecItem) => {
                          const catName = (item.category || "GENERAL").toUpperCase();
                          if (!categoriesMap.has(catName)) {
                            categoriesMap.set(catName, []);
                          }
                          categoriesMap.get(catName)!.push({
                            label: item.label || item.key || "Parameter",
                            value: item.value || "-",
                          });
                        });
                      } else if (typeof p === "object" && p !== null) {
                        Object.keys(p).forEach((catKey) => {
                          const catName = catKey.toUpperCase();
                          const items = p[catKey];
                          if (Array.isArray(items)) {
                            if (!categoriesMap.has(catName)) {
                              categoriesMap.set(catName, []);
                            }
                            items.forEach((it: any) => {
                              categoriesMap.get(catName)!.push({
                                label: it.key || it.label || "Parameter",
                                value: it.value || "-",
                              });
                            });
                          }
                        });
                      }
                    } catch (e) {
                      console.error("Failed to parse specificationsJson:", e);
                    }
                  }

                  if (categoriesMap.size === 0) {
                    if (isEV) {
                      categoriesMap.set("POWERTRAIN & BATTERY", [
                        { label: "Drivetrain", value: vehicle.fuelType || "Electric" },
                        { label: "Transmission", value: vehicle.transmission || "Direct Drive" },
                        { label: "Range / Efficiency", value: vehicle.mileage ? `${vehicle.mileage} km/charge` : "N/A" }
                      ]);
                      categoriesMap.set("BRAKES & TYRES", [
                        { label: "Brake Type", value: "Disc Front / Drum Rear" },
                        { label: "Tyres", value: "Tubeless Tires" }
                      ]);
                    } else {
                      categoriesMap.set("ENGINE", [
                        { label: "Displacement", value: vehicle.engineCc ? vehicle.engineCc + " cc" : "124 cc" },
                        { label: "Fuel System", value: vehicle.fuelType || "Fuel Injection (FI)" },
                        { label: "Efficiency / Mileage", value: vehicle.mileage ? vehicle.mileage + " km/l" : "52 km/l" }
                      ]);
                      categoriesMap.set("DIMENSIONS & WEIGHT", [
                        { label: "Fuel Tank Capacity", value: "5.2 L" },
                        { label: "Kerb Mass", value: "106 kg" }
                      ]);
                      categoriesMap.set("BRAKES & TYRES", [
                        { label: "Brake Type", value: "Disc Front / Drum Rear" },
                        { label: "Tyres", value: "Tubeless Tires" }
                      ]);
                    }
                  }

                  return (
                    <div className="specs-accordion-container" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                      {Array.from(categoriesMap.entries()).map(([catName, items]) => {
                        const isOpen = openCategoryMap[catName] !== false; // open by default
                        return (
                          <div key={catName} style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px", overflow: "hidden" }}>
                            <div
                              onClick={() => toggleCategory(catName)}
                              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", background: "#f8fafc", cursor: "pointer", userSelect: "none" }}
                            >
                              <h4 style={{ margin: 0, fontSize: "1rem", fontWeight: 800, color: "#0f172a", letterSpacing: "0.5px" }}>
                                {catName}
                              </h4>
                              {isOpen ? <ChevronUp size={20} color="#64748b" /> : <ChevronDown size={20} color="#64748b" />}
                            </div>

                            {isOpen && (
                              <table className="specs-detail-table" style={{ margin: 0, width: "100%" }}>
                                <tbody>
                                  {items.map((it, idx) => (
                                    <tr key={idx}>
                                      <td style={{ width: "40%", fontWeight: 600, color: "#64748b" }}>{it.label}</td>
                                      <td style={{ fontWeight: 700, color: "#0f172a" }}>{it.value}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      </section>

    </main>
  );
};

export default VehicleDetailsPage;
