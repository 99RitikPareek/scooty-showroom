/**
 * Helpers for switching showroom branding cleanly between Shri Hari Kinetic
 * and Shri Hari Suzuki based on the active vehicle brand or domain host.
 */

export const isKineticBrandName = (brandName?: string | null): boolean =>
  (brandName || "").toLowerCase().includes("kinetic");

export const isKineticHost = (): boolean =>
  typeof window !== "undefined" &&
  window.location.hostname.toLowerCase().includes("kinetic");

export const getShowroomDisplayName = (brandName?: string | null): string => {
  if (brandName && brandName.trim()) {
    return isKineticBrandName(brandName)
      ? "Shri Hari Kinetic"
      : "Shri Hari Suzuki";
  }
  return isKineticHost() ? "Shri Hari Kinetic" : "Shri Hari Suzuki";
};

export const getShowroomUpperName = (brandName?: string | null): string =>
  getShowroomDisplayName(brandName).toUpperCase();

export const getShowroomWebsite = (brandName?: string | null): string => {
  if (brandName && brandName.trim()) {
    return isKineticBrandName(brandName)
      ? "https://shriharikinetic.com"
      : "https://shriharisuzuki.com";
  }
  return isKineticHost()
    ? "https://shriharikinetic.com"
    : "https://shriharisuzuki.com";
};
