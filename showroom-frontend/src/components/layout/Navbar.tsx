import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  Menu,
  X,
  Phone,
  ChevronDown,
  BadgePercent,
  Wrench,
  CalendarDays,
  Zap,
} from "lucide-react";

import { isKineticHost } from "../../utils/branding";

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const kineticHost = isKineticHost();

  const closeMobileMenu = () => {
    setMobileOpen(false);
  };

  return (
    <header className="site-header">

      {/* ================= TOP BAR ================= */}

      <div className="top-bar">
        <div className="container top-bar-content">

          <div className="company-name">
            Shri Harivallabh Automobiles Services Pvt. Ltd. • Plot No 27, AB Rd, Kushmoda Chowki, Guna (M.P.) 473001
          </div>

          <a
            href="tel:9425131697"
            className="top-phone"
          >
            <Phone size={13} />
            +91 94251 31697
          </a>

        </div>
      </div>

      {/* ================= NAVBAR ================= */}

      <nav className="navbar">

        <div className="container navbar-inner">

          {/* ================= BRAND ================= */}

          <Link
            to="/"
            className="navbar-brand"
            onClick={closeMobileMenu}
          >
            {kineticHost ? (
              <div
                style={{
                  height: "42px",
                  width: "42px",
                  borderRadius: "10px",
                  background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 4px 12px rgba(16, 185, 129, 0.3)",
                }}
              >
                <Zap size={22} />
              </div>
            ) : (
              <img
                src="/suzuki-logo.png"
                alt="Suzuki Logo"
                style={{
                  height: "42px",
                  width: "auto",
                  objectFit: "contain",
                  display: "block",
                  filter: "drop-shadow(0 2px 6px rgba(230, 0, 18, 0.25))",
                }}
              />
            )}

            <div className="brand-text">
              <strong>SHRIHARI</strong>
              <span>{kineticHost ? "KINETIC" : "SUZUKI"}</span>
            </div>
          </Link>

          {/* ================= DESKTOP NAVIGATION ================= */}

          <div className="desktop-nav">

            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              Home
            </NavLink>

            <NavLink
              to="/vehicles"
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              All Vehicles
            </NavLink>

            {/* SCOOTERS DROPDOWN */}
            <div className="nav-dropdown">
              <Link to="/vehicles?category=SCOOTER" className="nav-link nav-dropdown-trigger">
                Scooters <ChevronDown size={13} className="dropdown-arrow" />
              </Link>
              <div className="nav-dropdown-menu">
                <Link to="/vehicles?category=SCOOTER" className="nav-dropdown-item title-item">
                  <span>All Scooters</span>
                  <span className="dropdown-subtitle">Explore Family & Sport Scooters</span>
                </Link>
                <div className="dropdown-divider" />
                <Link to="/vehicles?category=SCOOTER&model=Access" className="nav-dropdown-item">
                  <span className="item-name">Access 125</span>
                  <span className="item-badge">Bestseller</span>
                </Link>
                <Link to="/vehicles?category=SCOOTER&model=Avenis" className="nav-dropdown-item">
                  <span className="item-name">Avenis</span>
                  <span className="item-badge sport">Sporty</span>
                </Link>
                <Link to="/vehicles?category=SCOOTER&model=Burgman" className="nav-dropdown-item">
                  <span className="item-name">Burgman Street</span>
                  <span className="item-badge premium">Maxi</span>
                </Link>
              </div>
            </div>

            {/* BIKES DROPDOWN */}
            <div className="nav-dropdown">
              <Link to="/vehicles?category=BIKE" className="nav-link nav-dropdown-trigger">
                Bikes <ChevronDown size={13} className="dropdown-arrow" />
              </Link>
              <div className="nav-dropdown-menu">
                <Link to="/vehicles?category=BIKE" className="nav-dropdown-item title-item">
                  <span>All Motorcycles</span>
                  <span className="dropdown-subtitle">Performance & Racing Heritage</span>
                </Link>
                <div className="dropdown-divider" />
                <Link to="/vehicles?category=BIKE&model=Gixxer" className="nav-dropdown-item">
                  <span className="item-name">Gixxer</span>
                  <span className="item-badge">Naked Sport</span>
                </Link>
                <Link to="/vehicles?category=BIKE&model=SF" className="nav-dropdown-item">
                  <span className="item-name">Gixxer SF</span>
                  <span className="item-badge sport">Race Edition</span>
                </Link>
              </div>
            </div>

            {/* EV DROPDOWN */}
            <div className="nav-dropdown">
              <Link to="/vehicles?category=ELECTRIC" className="nav-link nav-dropdown-trigger">
                EV <ChevronDown size={13} className="dropdown-arrow" />
              </Link>
              <div className="nav-dropdown-menu">
                <Link to="/vehicles?category=ELECTRIC" className="nav-dropdown-item title-item">
                  <span>Electric Vehicles (EV)</span>
                  <span className="dropdown-subtitle">Clean Green Eco Mobility</span>
                </Link>
                <div className="dropdown-divider" />
                <Link to="/vehicles?category=ELECTRIC&model=Access" className="nav-dropdown-item">
                  <span className="item-name">Suzuki e-Access</span>
                  <span className="item-badge ev">Eco EV</span>
                </Link>
                <Link to="/vehicles?category=ELECTRIC&keyword=Kinetic" className="nav-dropdown-item">
                  <span className="item-name">Kinetic EV (DX / DX+)</span>
                  <span className="item-badge ev">Range-X LFP</span>
                </Link>

              </div>
            </div>

            {/* OFFERS */}

            <NavLink
              to="/offers"
              className={({ isActive }) =>
                `nav-link offers-nav-link ${isActive ? "active" : ""}`
              }
            >
              <BadgePercent size={15} />
              Offers
            </NavLink>

            {/* SERVICE */}
            <NavLink
              to="/service"
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <Wrench size={15} />
              Service
            </NavLink>

            <NavLink
              to="/test-ride"
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              Test Ride
            </NavLink>

            <NavLink
              to="/contact"
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              Contact
            </NavLink>

          </div>

          {/* ================= DESKTOP ACTIONS ================= */}

          <div className="navbar-actions">

            <a
              href="tel:9425131697"
              className="nav-call-btn"
              title="Call Showroom: +91 9425131697"
            >
              <Phone size={17} />
            </a>

            <Link
              to="/service"
              className="btn-header-action btn-service"
            >
              <Wrench size={15} />
              <span>Book Service</span>
            </Link>

            <Link
              to="/test-ride"
              className="btn-header-action btn-test-ride"
            >
              <CalendarDays size={16} />
              <span>Book Test Ride</span>
            </Link>

          </div>

          {/* ================= MOBILE MENU BUTTON ================= */}

          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() =>
              setMobileOpen(!mobileOpen)
            }
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X size={25} />
            ) : (
              <Menu size={25} />
            )}
          </button>

        </div>

        {/* ================= MOBILE NAVIGATION ================= */}

        {mobileOpen && (
          <div className="mobile-nav">

            <NavLink
              to="/"
              end
              onClick={closeMobileMenu}
              className="mobile-nav-link"
            >
              Home
            </NavLink>

            <NavLink
              to="/vehicles"
              onClick={closeMobileMenu}
              className="mobile-nav-link"
            >
              All Vehicles
            </NavLink>

            <div className="mobile-nav-subgroup">
              <div className="mobile-subgroup-title">Scooters</div>
              <Link to="/vehicles?category=SCOOTER&model=Access" onClick={closeMobileMenu} className="mobile-sublink">• Access 125</Link>
              <Link to="/vehicles?category=SCOOTER&model=Avenis" onClick={closeMobileMenu} className="mobile-sublink">• Avenis</Link>
              <Link to="/vehicles?category=SCOOTER&model=Burgman" onClick={closeMobileMenu} className="mobile-sublink">• Burgman Street</Link>
            </div>

            <div className="mobile-nav-subgroup">
              <div className="mobile-subgroup-title">Bikes</div>
              <Link to="/vehicles?category=BIKE&model=Gixxer" onClick={closeMobileMenu} className="mobile-sublink">• Gixxer</Link>
              <Link to="/vehicles?category=BIKE&model=SF" onClick={closeMobileMenu} className="mobile-sublink">• Gixxer SF</Link>
            </div>

            <div className="mobile-nav-subgroup">
              <div className="mobile-subgroup-title">EV Electric</div>
              <Link to="/vehicles?category=ELECTRIC&model=Access" onClick={closeMobileMenu} className="mobile-sublink">• Suzuki e-Access (EV Access)</Link>
              <Link to="/vehicles?category=ELECTRIC&keyword=Kinetic" onClick={closeMobileMenu} className="mobile-sublink">• Kinetic EV (DX / DX+)</Link>
            </div>

            {/* MOBILE OFFERS */}

            <NavLink
              to="/offers"
              onClick={closeMobileMenu}
              className="mobile-nav-link offers-mobile-link"
            >
              <BadgePercent size={16} />
              Offers & Discounts
            </NavLink>

            <NavLink
              to="/service"
              onClick={closeMobileMenu}
              className="mobile-nav-link"
            >
              <Wrench size={16} />
              Book Service & Maintenance
            </NavLink>

            <NavLink
              to="/test-ride"
              onClick={closeMobileMenu}
              className="mobile-nav-link"
            >
              <CalendarDays size={16} />
              Book Free Test Ride
            </NavLink>

            <NavLink
              to="/contact"
              onClick={closeMobileMenu}
              className="mobile-nav-link"
            >
              Contact Showroom
            </NavLink>

            <a
              href="tel:9425131697"
              className="mobile-call-btn"
              onClick={closeMobileMenu}
            >
              <Phone size={18} />
              Call +91 94251 31697
            </a>

          </div>
        )}

      </nav>

    </header>
  );
};

export default Navbar;
