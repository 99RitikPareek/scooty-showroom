import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Vehicle } from "../types/vehicle";
import { getImageUrl } from "./imageUtils";
import {
  getShowroomDisplayName,
  getShowroomUpperName,
  getShowroomWebsite,
  isKineticBrandName,
} from "./branding";

const loadImageAsBase64 = (url: string): Promise<string | null> => {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const dataURL = canvas.toDataURL("image/jpeg", 0.9);
          resolve(dataURL);
        } else {
          resolve(null);
        }
      } catch (err) {
        console.error("Canvas export failed:", err);
        resolve(null);
      }
    };
    img.onerror = (e) => {
      console.error("Failed to load image for PDF:", url, e);
      resolve(null);
    };
    img.src = url;
  });
};

export const generateVehicleBrochure = async (vehicle: Vehicle) => {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 14;

  const isKinetic = isKineticBrandName(vehicle.brandName);
  const showroomName = getShowroomDisplayName(vehicle.brandName);
  const showroomUpper = getShowroomUpperName(vehicle.brandName);
  const showroomWebsite = getShowroomWebsite(vehicle.brandName);

  // 1. Brand-Aware Header Banner (Emerald for Kinetic EV, Red for Suzuki)
  if (isKinetic) {
    doc.setFillColor(5, 150, 105);
  } else {
    doc.setFillColor(220, 38, 38);
  }
  doc.rect(0, 0, pageWidth, 28, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text(showroomUpper, 14, 15);

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.text(
    isKinetic
      ? "Official Authorised Kinetic EV Showroom"
      : "Official Authorised Suzuki Two-Wheeler Showroom",
    14,
    21
  );

  doc.setFontSize(8);
  doc.text("Plot No 27, AB Rd, Kushmoda Chowki, Guna (M.P.) 473001 • Phone: +91 9425131697", pageWidth - 14, 16, { align: "right" });
  doc.text(`Website: ${showroomWebsite}`, pageWidth - 14, 21, { align: "right" });

  y = 34;

  // Load Vehicle Image
  const rawImgUrl = vehicle.primaryImageUrl || (vehicle.images && vehicle.images.length > 0 ? vehicle.images[0].imageUrl : "");
  const fullImgUrl = getImageUrl(rawImgUrl);
  const imgBase64 = fullImgUrl ? await loadImageAsBase64(fullImgUrl) : null;

  // 2. Vehicle Hero Box
  const heroBoxHeight = 42;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, pageWidth - 28, heroBoxHeight, 3, 3, "FD");

  // Left Content Details
  const leftX = 18;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(15);
  doc.setFont("helvetica", "bold");
  doc.text(`${vehicle.brandName || "Suzuki"} ${vehicle.name}`, leftX, y + 10);

  if (vehicle.variant || vehicle.model) {
    doc.setFontSize(9.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(`${vehicle.model || ""} ${vehicle.variant ? "• " + vehicle.variant : ""}`, leftX, y + 16);
  }

  doc.setFontSize(12.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(220, 38, 38);
  const priceFormatted = Number(vehicle.price || 0).toLocaleString("en-IN");
  doc.text(`Ex-Showroom Price: Rs. ${priceFormatted}`, leftX, y + 24);

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  const specsSummary = `Category: ${vehicle.category || "SCOOTER"}  |  Mileage/Range: ${vehicle.mileage || "N/A"} ${vehicle.category === "ELECTRIC" ? "km/charge" : "km/l"}  |  Fuel: ${vehicle.fuelType || "PETROL"}`;
  doc.text(specsSummary, leftX, y + 32);

  // Right Side: Embedded Vehicle Image
  if (imgBase64) {
    try {
      const imgWidth = 56;
      const imgHeight = 36;
      const imgX = pageWidth - 14 - imgWidth - 3;
      const imgY = y + 3;

      // Draw clean white border card for vehicle image
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(imgX - 1, imgY - 1, imgWidth + 2, imgHeight + 2, 2, 2, "FD");

      doc.addImage(imgBase64, "JPEG", imgX, imgY, imgWidth, imgHeight);
    } catch (e) {
      console.error("Failed to add image to PDF:", e);
    }
  }

  y += heroBoxHeight + 6;

  // Available Colors
  if (vehicle.color) {
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("Available Color Variants: ", 14, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(51, 65, 85);
    const colorText = doc.splitTextToSize(vehicle.color, pageWidth - 52 - 14);
    doc.text(colorText, 52, y);
    y += Math.max(colorText.length * 4, 6) + 2;
  }

  // 3. Technical Specifications Table
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text("TECHNICAL SPECIFICATIONS", 14, y);
  y += 4;

  let specRows: [string, string, string][] = [];

  if (vehicle.specificationsJson) {
    try {
      const parsed = JSON.parse(vehicle.specificationsJson);
      if (Array.isArray(parsed)) {
        specRows = parsed.map((item: any) => [
          (item.category || item.label || "SPECIFICATION").toUpperCase(),
          item.label || item.key || "Parameter",
          item.value || "-"
        ]);
      } else if (typeof parsed === "object" && parsed !== null) {
        Object.keys(parsed).forEach((catKey) => {
          const catVal = parsed[catKey];
          if (Array.isArray(catVal)) {
            catVal.forEach((it: any) => {
              specRows.push([
                catKey.toUpperCase(),
                it.key || it.label || "Parameter",
                it.value || "-"
              ]);
            });
          } else if (typeof catVal === "object" && catVal !== null) {
            Object.entries(catVal).forEach(([k, v]) => {
              specRows.push([
                catKey.toUpperCase(),
                k,
                String(v)
              ]);
            });
          }
        });
      }
    } catch (e) {
      console.error("Error parsing specificationsJson for PDF:", e);
    }
  }

  if (specRows.length === 0) {
    specRows = [
      ["ENGINE", "Displacement", `${vehicle.engineCc || 124} cc`],
      ["ENGINE", "Engine Type", "4-Stroke, 1-Cylinder, Air Cooled"],
      ["ENGINE", "Fuel System", vehicle.fuelType || "Fuel Injection (FI)"],
      ["DIMENSIONS", "Fuel Tank Capacity", "5.2 Litres"],
      ["DIMENSIONS", "Kerb Mass", "106 kg"],
      ["BRAKES", "Front Brake", "Disc Brake"],
      ["BRAKES", "Rear Brake", "Drum Brake"],
      ["TYRES", "Front Tyre", "90/90-12 Tubeless"],
      ["TYRES", "Rear Tyre", "90/100-10 Tubeless"],
      ["ELECTRICALS", "Headlight", "LED Headlamp"]
    ];
  }

  autoTable(doc, {
    startY: y,
    head: [["Category / System", "Parameter", "Specification Value"]],
    body: specRows,
    theme: "striped",
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    styles: { fontSize: 8, cellPadding: 2 },
    margin: { left: 14, right: 14 }
  });

  // @ts-ignore
  y = doc.lastAutoTable.finalY + 8;

  // 4. Key Highlights & Features
  let featureItems: Array<{ title: string; description: string }> = [];

  if (vehicle.featuresJson) {
    try {
      const parsedFeats = JSON.parse(vehicle.featuresJson);
      if (Array.isArray(parsedFeats) && parsedFeats.length > 0) {
        featureItems = parsedFeats.map((f: any) => ({
          title: typeof f === "string" ? f : (f.title || f.highlight || f.name || ""),
          description: typeof f === "object" ? (f.description || f.desc || "") : "",
        })).filter(f => f.title);
      }
    } catch (e) {
      console.error("Error parsing featuresJson for PDF:", e);
    }
  }

  if (featureItems.length === 0) {
    const brandLabel = vehicle.brandName || "Showroom";
    const isEv =
      vehicle.category?.toUpperCase() === "ELECTRIC" ||
      vehicle.fuelType?.toUpperCase() === "ELECTRIC";

    featureItems = isEv
      ? [
          { title: "Zero-Emission Electric Drivetrain", description: "Silent, smooth electric motor with instant torque and eco-friendly performance." },
          { title: "Certified Battery & Regen Tech", description: "Safety-certified EV battery pack with regenerative energy recovery and home AC charging." },
          { title: "Smart Connected Digital Console", description: "Digital instrument cluster with range telemetry, navigation, and smart ride modes." },
          { title: `${brandLabel} Official Warranty`, description: `Authorized ${brandLabel} warranty & service support at our showroom.` },
        ]
      : [
          { title: `${brandLabel} Ride Connect Console`, description: "Turn-by-turn navigation alerts, call & SMS notifications right on instrument cluster." },
          { title: "SEP FI Engine Technology", description: "Eco Performance engine delivers maximum power output with high fuel efficiency." },
          { title: "Spacious Storage & USB Charging", description: "Large under-seat storage paired with front rack & USB mobile charging port." },
          { title: `5-Year Official ${brandLabel} Warranty`, description: `Authorized dealership warranty & comprehensive service support at ${showroomName} Guna.` },
        ];
  }

  if (featureItems.length > 0) {
    if (y > 220) {
      doc.addPage();
      y = 20;
    }

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text("KEY HIGHLIGHTS & FEATURES", 14, y);
    y += 7;

    featureItems.forEach((f) => {
      if (y > 260) {
        doc.addPage();
        y = 20;
      }

      doc.setFontSize(8.5);
      doc.setFont("helvetica", "bold");
      if (isKinetic) {
        doc.setTextColor(5, 150, 105);
      } else {
        doc.setTextColor(220, 38, 38);
      }
      
      const titleText = `• ${f.title.toUpperCase()}`;
      const splitTitle = doc.splitTextToSize(titleText, pageWidth - 28);
      doc.text(splitTitle, 14, y);
      y += splitTitle.length * 4;

      if (f.description) {
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(51, 65, 85);
        const splitDesc = doc.splitTextToSize(f.description, pageWidth - 19 - 14);
        doc.text(splitDesc, 19, y);
        y += splitDesc.length * 3.8 + 3;
      } else {
        y += 2;
      }
    });
  }

  // 5. Footer Assurance
  doc.setFillColor(241, 245, 249);
  doc.rect(0, 282, pageWidth, 15, "F");

  doc.setFontSize(7.5);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(15, 23, 42);
  doc.text(`${showroomUpper} • Official Authorised Dealer Guna`, 14, 288);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text(`Spot Loan & Finance Available • Genuine ${vehicle.brandName || "Showroom"} Warranty`, pageWidth - 14, 288, { align: "right" });

  const filename = `${(vehicle.name || "Suzuki_Vehicle").replace(/[^a-zA-Z0-9]/g, "_")}_Brochure.pdf`;
  doc.save(filename);
};
