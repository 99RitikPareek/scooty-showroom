import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowRight,
  Bike,
  Phone,
  MapPin,
  CalendarDays,
  BadgeCheck,
  BadgePercent,
  LoaderCircle,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
  Wrench,
  CreditCard,
  Star,
  Users,
  Award,
  CheckCircle2,
  Sparkles,
  Zap,
} from "lucide-react";

import VehicleCard from "../../components/vehicle/VehicleCard";
import KineticVideoShowcase from "../../components/home/KineticVideoShowcase";
import vehicleService from "../../services/vehicleService";
import offerService from "../../services/offerService";

import type { Vehicle } from "../../types/vehicle";
import type { OfferResponse } from "../../types/offer";

const HomePage = () => {
  const [featuredVehicles, setFeaturedVehicles] = useState<Vehicle[]>([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [vehicleError, setVehicleError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"ALL" | "SCOOTER" | "MOTORCYCLE" | "ELECTRIC">("ALL");

  const [offers, setOffers] = useState<OfferResponse[]>([]);
  const [offersLoading, setOffersLoading] = useState(true);

  useEffect(() => {
    const loadFeaturedVehicles = async () => {
      try {
        setLoadingVehicles(true);
        setVehicleError("");

        const data = await vehicleService.getFeatured();
        setFeaturedVehicles(data);
      } catch (err) {
        console.error("Failed to load featured vehicles:", err);
        setVehicleError("Unable to load featured vehicles right now.");
      } finally {
        setLoadingVehicles(false);
      }
    };

    const loadOffers = async () => {
      try {
        setOffersLoading(true);
        const data = await offerService.getActive();
        setOffers(data);
      } catch (err) {
        console.error("Failed to load offers:", err);
      } finally {
        setOffersLoading(false);
      }
    };

    loadFeaturedVehicles();
    loadOffers();
  }, []);

  const filteredVehicles = featuredVehicles.filter((v) => {
    if (selectedCategory === "ALL") return true;
    if (selectedCategory === "ELECTRIC") return v.category?.toUpperCase() === "ELECTRIC" || v.fuelType?.toUpperCase() === "ELECTRIC";
    if (selectedCategory === "SCOOTER") return v.category?.toUpperCase() === "SCOOTER";
    if (selectedCategory === "MOTORCYCLE") return v.category?.toUpperCase() === "MOTORCYCLE" || v.category?.toUpperCase() === "BIKE";
    return true;
  });

  return (
    <main className="home-page">

      {/* =========================================================
          HERO SECTION WITH VIDEO BACKGROUND & GLASSMORPHISM
         ========================================================= */}
      <section className="hero-section">
        <video
          className="hero-video"
          autoPlay
          loop
          muted
          playsInline
          poster="/src/assets/hero.png"
        >
          <source src="/videos/suzuki-scooter.mp4" type="video/mp4" />
          Your browser does not support the video tag.
        </video>

        <div className="hero-video-overlay" />

        <div className="container">
          <div className="hero-content">
            <div className="hero-text">
              <div className="hero-badge">
                <ShieldCheck size={15} />
                <span>SHRI HARI SUZUKI • AUTHORISED DEALERSHIP</span>
              </div>

              <h1>
                Ride Your <br />
                <span className="hero-blue-title">Suzuki Dreams</span>
              </h1>

              <p>
                Experience the perfect blend of performance, luxury & fuel efficiency.
                Explore Suzuki Access 125, Burgman Street, Avenis, Gixxer 150 & e-Access EV at Gunas leading Suzuki showroom.
              </p>

              <div className="hero-actions">
                <Link to="/vehicles" className="btn btn-primary">
                  Explore Showroom
                  <ArrowRight size={18} />
                </Link>

                <Link to="/test-ride" className="btn btn-outline-light">
                  <CalendarDays size={18} />
                  Book Test Ride
                </Link>
              </div>

              {/* Floating Quick Action Strip */}
              <div className="hero-quick-strip">
                <Link to="/service" className="quick-chip">
                  <Wrench size={15} color="#38bdf8" />
                  <span>Book Service</span>
                </Link>

                <Link to="/offers" className="quick-chip">
                  <BadgePercent size={15} color="#38bdf8" />
                  <span>Latest Offers</span>
                </Link>

                <a
                  href="https://wa.me/919425131697?text=Hello%20Shri%20Hari%20Suzuki%20Guna,%20I%20want%20information%20about%20your%20vehicles."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="quick-chip wa-chip"
                >
                  <MessageSquare size={15} color="#25d366" />
                  <span>WhatsApp Chat</span>
                </a>

                <a
                  href="#kinetic-ev-showcase"
                  onClick={(e) => {
                    e.preventDefault();
                    document
                      .getElementById("kinetic-ev-showcase")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="quick-chip kinetic-chip"
                >
                  <Zap size={15} color="#34d399" />
                  <span>Kinetic EV Film</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          TRUST STATS COUNTER STRIP
         ========================================================= */}
      <section className="trust-stats-strip">
        <div className="container">
          <div className="trust-stats-grid">
            <div className="trust-stat-card">
              <div className="trust-stat-icon">
                <Users size={24} color="#38bdf8" />
              </div>
              <div>
                <strong>10,000+</strong>
                <span>Happy Suzuki Owners</span>
              </div>
            </div>

            <div className="trust-stat-card">
              <div className="trust-stat-icon">
                <Award size={24} color="#38bdf8" />
              </div>
              <div>
                <strong>#1 Dealership</strong>
                <span>Authorised in Guna</span>
              </div>
            </div>

            <div className="trust-stat-card">
              <div className="trust-stat-icon">
                <ShieldCheck size={24} color="#38bdf8" />
              </div>
              <div>
                <strong>5-Year Warranty</strong>
                <span>Official Suzuki Support</span>
              </div>
            </div>

            <div className="trust-stat-card">
              <div className="trust-stat-icon">
                <Star size={24} color="#f59e0b" />
              </div>
              <div>
                <strong>4.9 ★ Rating</strong>
                <span>Verified Customer Score</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          KINETIC WATTS & VOLTS EV EMBEDDED VIDEO SHOWCASE
         ========================================================= */}
      <KineticVideoShowcase />

      {/* =========================================================
          EXPLORE OUR RANGE (NEW & PRE-OWNED CARDS)
         ========================================================= */}
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <span>EXPLORE OUR RANGE</span>
            <h2>Find The Perfect Ride For You</h2>
            <p>Choose from our brand new Suzuki scooters & bikes or quality pre-owned vehicles.</p>
          </div>

          <div className="type-grid-v2">
            {/* NEW VEHICLES CARD */}
            <div className="range-card-v2 new-range-card">
              <div className="range-card-image-wrap">
                <img src="/banners/new-suzuki-showroom.jpg" alt="Brand New Suzuki Range" className="range-card-img" />
                <div className="range-card-img-overlay" />
                <div className="range-badge">
                  <Sparkles size={14} />
                  <span>BRAND NEW SUZUKI RANGE</span>
                </div>
              </div>

              <div className="range-card-body">
                <h3>Brand New Suzuki Range</h3>
                <p>Explore official Suzuki scooters & motorcycles equipped with SEP engine technology & digital navigation console.</p>

                <ul className="range-bullets">
                  <li className="bullet-chip red-chip">
                    <span className="bullet-icon-wrap red-icon"><CheckCircle2 size={15} /></span>
                    <span>Latest SEP Engine & High Fuel Efficiency</span>
                  </li>
                  <li className="bullet-chip red-chip">
                    <span className="bullet-icon-wrap red-icon"><CheckCircle2 size={15} /></span>
                    <span>5-Year Official Suzuki Warranty Support</span>
                  </li>
                  <li className="bullet-chip red-chip">
                    <span className="bullet-icon-wrap red-icon"><CheckCircle2 size={15} /></span>
                    <span>Bluetooth Digital Console & Navigation</span>
                  </li>
                  <li className="bullet-chip red-chip">
                    <span className="bullet-icon-wrap red-icon"><CheckCircle2 size={15} /></span>
                    <span>Instant Low-EMI Finance & Spot Delivery</span>
                  </li>
                  <li className="bullet-chip red-chip">
                    <span className="bullet-icon-wrap red-icon"><CheckCircle2 size={15} /></span>
                    <span>100% Genuine Parts & Official Spares</span>
                  </li>
                </ul>

                <Link to="/vehicles?type=NEW" className="range-btn btn-primary-gradient">
                  Explore New Range
                  <ArrowRight size={18} />
                </Link>
              </div>
            </div>

            {/* PRE-OWNED VEHICLES CARD */}
            <div className="range-card-v2 used-range-card">
              <div className="range-card-image-wrap">
                <img src="/banners/certified-preowned-suzuki.jpg" alt="Certified Pre-Owned Vehicles" className="range-card-img" />
                <div className="range-card-img-overlay" />
                <div className="range-badge preowned-badge">
                  <BadgeCheck size={14} />
                  <span>50-POINT CHECKED PRE-OWNED</span>
                </div>
              </div>

              <div className="range-card-body">
                <h3>Certified Pre-Owned Vehicles</h3>
                <p>Quality 50-point checked pre-owned scooters & motorcycles with transparent pricing, full history & warranty.</p>

                <ul className="range-bullets">
                  <li className="bullet-chip blue-chip">
                    <span className="bullet-icon-wrap blue-icon"><CheckCircle2 size={15} /></span>
                    <span>50-Point Quality Inspection Certified</span>
                  </li>
                  <li className="bullet-chip blue-chip">
                    <span className="bullet-icon-wrap blue-icon"><CheckCircle2 size={15} /></span>
                    <span>Verified Vehicle History & RC Documentation</span>
                  </li>
                  <li className="bullet-chip blue-chip">
                    <span className="bullet-icon-wrap blue-icon"><CheckCircle2 size={15} /></span>
                    <span>Best Resale Value & Exchange Bonus</span>
                  </li>
                  <li className="bullet-chip blue-chip">
                    <span className="bullet-icon-wrap blue-icon"><CheckCircle2 size={15} /></span>
                    <span>Refurbished Condition & Warranty Guarantee</span>
                  </li>
                  <li className="bullet-chip blue-chip">
                    <span className="bullet-icon-wrap blue-icon"><CheckCircle2 size={15} /></span>
                    <span>Hassle-Free Name Transfer & Insurance</span>
                  </li>
                </ul>

                <Link to="/vehicles?type=USED" className="range-btn btn-blue-gradient">
                  Explore Pre-Owned Vehicles
                  <ArrowRight size={18} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          FEATURED VEHICLES SECTION WITH CATEGORY FILTERS
         ========================================================= */}
      <section className="section featured-section">
        <div className="container">
          <div className="home-section-header">
            <div>
              <span className="home-section-eyebrow">
                OUR SHOWROOM HIGHLIGHTS
              </span>
              <h2>Featured Suzuki Lineup</h2>
              <p>Discover our top-rated scooters, motorcycles & electric vehicles in Guna.</p>
            </div>

            <Link to="/vehicles" className="home-section-link">
              View All Vehicles
              <ArrowRight size={17} />
            </Link>
          </div>

          {/* Interactive Category Filter Tabs */}
          <div className="home-category-tabs">
            <button
              type="button"
              className={`cat-tab-btn ${selectedCategory === "ALL" ? "active" : ""}`}
              onClick={() => setSelectedCategory("ALL")}
            >
              All Vehicles ({featuredVehicles.length})
            </button>
            <button
              type="button"
              className={`cat-tab-btn ${selectedCategory === "SCOOTER" ? "active" : ""}`}
              onClick={() => setSelectedCategory("SCOOTER")}
            >
              🛵 Scooters
            </button>
            <button
              type="button"
              className={`cat-tab-btn ${selectedCategory === "MOTORCYCLE" ? "active" : ""}`}
              onClick={() => setSelectedCategory("MOTORCYCLE")}
            >
              🏍️ Bikes & Motorcycles
            </button>
            <button
              type="button"
              className={`cat-tab-btn ${selectedCategory === "ELECTRIC" ? "active" : ""}`}
              onClick={() => setSelectedCategory("ELECTRIC")}
            >
              ⚡ Electric EV
            </button>
          </div>

          {loadingVehicles ? (
            <div className="home-offers-state">
              <LoaderCircle size={32} className="spin" />
              <span>Loading featured vehicles...</span>
            </div>
          ) : vehicleError ? (
            <div className="home-offers-state error">
              <AlertCircle size={32} />
              <span>{vehicleError}</span>
            </div>
          ) : filteredVehicles.length === 0 ? (
            <div className="home-offers-state">
              <Bike size={32} />
              <span>No vehicles found in this category right now.</span>
            </div>
          ) : (
            <div className="vehicles-grid">
              {filteredVehicles.map((vehicle) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                />
              ))}
            </div>
          )}

          {!loadingVehicles && !vehicleError && featuredVehicles.length > 0 && (
            <div className="featured-view-all" style={{ textAlign: "center", marginTop: "40px" }}>
              <Link to="/vehicles" className="btn btn-primary">
                View Full Showroom Inventory
                <ArrowRight size={18} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* =========================================================
          WHY CHOOSE US SECTION
         ========================================================= */}
      <section className="section why-section">
        <div className="container">
          <div className="section-heading">
            <span>WHY CHOOSE US</span>
            <h2>Why Choose Shri Hari Suzuki Guna</h2>
            <p>We make buying and servicing your vehicle simple, transparent, and rewarding.</p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">
                <ShieldCheck size={26} />
              </div>
              <h3>Authorised Suzuki Dealer</h3>
              <p>Official authorised Suzuki dealership in Guna offering authentic sales, service & warranty support.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <BadgePercent size={26} />
              </div>
              <h3>Best Price & Offers</h3>
              <p>100% transparent pricing with exclusive showroom cashback, festival offers & exchange bonuses.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <CreditCard size={26} />
              </div>
              <h3>Instant Low-EMI Finance</h3>
              <p>Hassle-free vehicle loans with minimal documentation, low interest rates & instant approvals.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">
                <Wrench size={26} />
              </div>
              <h3>Genuine Spares & Service</h3>
              <p>Certified Suzuki mechanics, state-of-the-art diagnostic tools & 100% genuine spare parts.</p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          OFFERS SECTION
         ========================================================= */}
      <section className="home-offers-section">
        <div className="container">
          <div className="home-section-header">
            <div>
              <span className="home-section-eyebrow">
                EXCLUSIVE SHOWROOM OFFERS
              </span>
              <h2>Active Offers & Discounts</h2>
              <p>Get the best deals on your favourite Suzuki vehicles.</p>
            </div>

            <Link to="/offers" className="home-section-link">
              View All Offers
              <ArrowRight size={17} />
            </Link>
          </div>

          {offersLoading ? (
            <div className="home-offers-state">
              <LoaderCircle size={32} className="spin" />
              <span>Loading latest offers...</span>
            </div>
          ) : offers.length === 0 ? (
            <div className="home-offers-state">
              <BadgePercent size={32} />
              <span>No active offers available right now. Contact showroom for special spot deals!</span>
            </div>
          ) : (
            <div className="home-offers-grid">
              {offers.map((offer) => (
                <article key={offer.id} className="home-offer-card">
                  <div className="home-offer-card-top">
                    <div className="home-offer-icon">
                      <BadgePercent size={22} />
                    </div>
                    <span className="home-offer-badge">Special Offer</span>
                  </div>

                  <div className="home-offer-content">
                    <h3>{offer.title}</h3>
                    <p>{offer.description || "Limited time offer available on selected vehicles."}</p>

                    <strong className="home-offer-discount">
                      {offer.discountType?.toUpperCase() === "PERCENTAGE"
                        ? `${Number(offer.discountValue)}% OFF`
                        : offer.discountType?.toUpperCase() === "FIXED"
                        ? `₹${Number(offer.discountValue).toLocaleString("en-IN")} OFF`
                        : `${Number(offer.discountValue).toLocaleString("en-IN")} ${offer.discountType || ""}`}
                    </strong>
                  </div>

                  <div className="home-offer-vehicle">
                    <Bike size={16} />
                    <span>{offer.vehicleName || `Vehicle #${offer.vehicleId}`}</span>
                  </div>

                  <div className="home-offer-date">
                    <CalendarDays size={16} />
                    <span>{offer.startDate} — {offer.endDate}</span>
                  </div>

                  <Link to={`/enquiry/${offer.vehicleId}`} className="home-offer-btn">
                    Enquire Offer Deal
                    <ArrowRight size={16} />
                  </Link>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* =========================================================
          CUSTOMER ENQUIRY SECTION (RESTORED)
         ========================================================= */}
      <section className="home-enquiry-section">
        <div className="container">
          <div className="home-enquiry-content">
            <div className="home-enquiry-icon">
              <MessageSquare size={30} />
            </div>

            <div className="home-enquiry-text">
              <h2 className="home-enquiry-heading">HAVE A QUESTION?</h2>
              <p className="home-enquiry-highlight">Get in touch with our showroom team! Ask about pricing, availability, features and EMI finance.</p>
            </div>

            <Link to="/enquiry" className="home-enquiry-btn">
              Enquire Now
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* =========================================================
          CUSTOMER TESTIMONIALS SECTION
         ========================================================= */}
      <section className="section testimonials-section">
        <div className="container">
          <div className="section-heading">
            <span className="section-eyebrow-red">WHAT OUR RIDERS SAY</span>
            <h2>Customer Experiences at Shri Hari Suzuki</h2>
            <p>Read real feedback from happy scooter & motorcycle owners in Guna.</p>
          </div>

          <div className="testimonials-grid">
            <div className="testimonial-card">
              <div className="testi-stars">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={16} fill="#f59e0b" color="#f59e0b" />
                ))}
              </div>
              <p className="testi-text">
                "Bought Suzuki Access 125 from Shri Hari Suzuki Guna. Excellent customer service, transparent pricing, and instant loan approval. Highly recommended!"
              </p>
              <div className="testi-author">
                <div className="testi-avatar">RP</div>
                <div>
                  <strong>Rahul Sharma</strong>
                  <span>Bought Access 125 • Verified Buyer</span>
                </div>
              </div>
            </div>

            <div className="testimonial-card">
              <div className="testi-stars">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={16} fill="#f59e0b" color="#f59e0b" />
                ))}
              </div>
              <p className="testi-text">
                "The Burgman Street Ride Connect Edition is fantastic! Smooth ride quality and the team at Kushmoda Chowki showroom delivered my vehicle on the same day."
              </p>
              <div className="testi-author">
                <div className="testi-avatar">AK</div>
                <div>
                  <strong>Amit Kumar</strong>
                  <span>Bought Burgman Street • Verified Buyer</span>
                </div>
              </div>
            </div>

            <div className="testimonial-card">
              <div className="testi-stars">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={16} fill="#f59e0b" color="#f59e0b" />
                ))}
              </div>
              <p className="testi-text">
                "Great experience servicing my Gixxer SF 150 at their official service center. Genuine Suzuki spare parts and quick turnaround time!"
              </p>
              <div className="testi-author">
                <div className="testi-avatar">VS</div>
                <div>
                  <strong>Vikram Singh</strong>
                  <span>Gixxer SF Owner • Verified Service Customer</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          SHOWROOM LOCATION & CONTACT CTA
         ========================================================= */}
      <section className="showroom-cta">
        <div className="container showroom-cta-content">
          <div>
            <span>VISIT SHRI HARI SUZUKI GUNA</span>
            <h2>Ready To Experience The Ride?</h2>
            <p>Visit our official dealership at Kushmoda Chowki for test rides, festive offers and professional assistance.</p>

            <div className="location-info">
              <MapPin size={22} color="#ff4d4d" />
              <div>
                <strong style={{ color: "#ffffff", fontSize: "1.05rem" }}>Showroom Address</strong>
                <p style={{ margin: "4px 0 0", color: "#cbd5e1", fontSize: "0.95rem" }}>
                  Plot No 27, AB Rd, Kushmoda Chowki,<br />
                  Guna, Madhya Pradesh - 473001
                </p>
              </div>
            </div>
          </div>

          <div className="showroom-actions">
            <a href="tel:+919425131697" className="btn btn-light">
              <Phone size={18} />
              Call Showroom
            </a>

            <a
              href="https://maps.app.goo.gl/uX38YtBwzG4c14k28"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline-light"
            >
              <MapPin size={18} />
              Get Google Maps Directions
            </a>
          </div>
        </div>
      </section>

    </main>
  );
};

export default HomePage;
