import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgePercent,
  CalendarDays,
  ExternalLink,
  MessageSquare,
  ShieldCheck,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from "lucide-react";

const KINETIC_YT_VIDEO_ID = "XUMjOkGF5GM";
const CLIP_START_SECONDS = 30;
const CLIP_END_SECONDS = 60;

interface YTPlayerInstance {
  playVideo: () => void;
  mute: () => void;
  unMute: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  destroy: () => void;
}

interface YTPlayerOptions {
  videoId: string;
  host?: string;
  playerVars?: Record<string, string | number>;
  events?: {
    onReady?: (event: { target: YTPlayerInstance }) => void;
    onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
    onError?: () => void;
  };
}

interface YTNamespace {
  Player: new (element: HTMLElement, options: YTPlayerOptions) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

/**
 * Unified split-screen hero displaying independent Suzuki (left) and
 * Kinetic EV embedded 30s-60s loop (right) content over each brand's video.
 */
const KineticVideoShowcase = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);

  const [playerReady, setPlayerReady] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let loopTimer: number | null = null;
    const container = containerRef.current;
    if (!container) return;

    const initPlayer = () => {
      if (cancelled || !window.YT?.Player || !containerRef.current) return;

      const mountTarget = document.createElement("div");
      containerRef.current.innerHTML = "";
      containerRef.current.appendChild(mountTarget);

      playerRef.current = new window.YT.Player(mountTarget, {
        videoId: KINETIC_YT_VIDEO_ID,
        host: "https://www.youtube.com",
        playerVars: {
          autoplay: 1,
          mute: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          start: CLIP_START_SECONDS,
          end: CLIP_END_SECONDS,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            event.target.mute();
            event.target.seekTo(CLIP_START_SECONDS, true);
            event.target.playVideo();
            setPlayerReady(true);

            loopTimer = window.setInterval(() => {
              const p = playerRef.current;
              if (!p || typeof p.getCurrentTime !== "function") return;
              const currentTime = p.getCurrentTime();
              if (
                typeof currentTime === "number" &&
                (currentTime >= CLIP_END_SECONDS - 0.3 || currentTime < CLIP_START_SECONDS - 1)
              ) {
                p.seekTo(CLIP_START_SECONDS, true);
              }
            }, 400);
          },
          onStateChange: (event) => {
            if (cancelled) return;
            const endedState = window.YT?.PlayerState?.ENDED ?? 0;
            const playingState = window.YT?.PlayerState?.PLAYING ?? 1;

            if (event.data === playingState) {
              setPlayerReady(true);
            } else if (event.data === endedState) {
              event.target.seekTo(CLIP_START_SECONDS, true);
              event.target.playVideo();
            }
          },
          onError: () => {
            if (!cancelled) setPlayerReady(false);
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const previousCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (previousCallback) previousCallback();
        initPlayer();
      };

      const apiUrl = "https://www.youtube.com/iframe_api";
      if (!document.querySelector(`script[src="${apiUrl}"]`)) {
        const script = document.createElement("script");
        script.src = apiUrl;
        script.async = true;
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      if (loopTimer !== null) {
        window.clearInterval(loopTimer);
      }
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore teardown errors if iframe was already removed.
        }
        playerRef.current = null;
      }
      if (container) {
        container.innerHTML = "";
      }
    };
  }, []);

  const handleToggleMute = () => {
    const p = playerRef.current;
    if (!p) return;
    if (isMuted) {
      p.unMute();
      setIsMuted(false);
    } else {
      p.mute();
      setIsMuted(true);
    }
  };

  return (
    <section className="hero-split-section">
      <div className="hero-split-grid">
        {/* LEFT PANE: SUZUKI */}
        <div className="hero-split-pane suzuki-pane">
          <video
            className="hero-split-video"
            autoPlay
            loop
            muted
            playsInline
            poster="/src/assets/hero.png"
          >
            <source src="/videos/suzuki-scooter.mp4" type="video/mp4" />
            Your browser does not support the video tag.
          </video>

          <div className="hero-split-pane-overlay suzuki-overlay" />

          <div className="hero-split-pane-inner">
            <div className="hero-badge">
              <ShieldCheck size={15} />
              <span>SHRI HARI SUZUKI • AUTHORISED DEALERSHIP</span>
            </div>

            <h1>
              Ride Your <br />
              <span className="hero-blue-title">Suzuki Dreams</span>
            </h1>

            <p>
              Experience performance, luxury &amp; efficiency with Access 125,
              Burgman Street, Avenis, Gixxer &amp; e-Access EV in Guna.
            </p>

            <div className="hero-actions">
              <Link to="/vehicles" className="btn btn-primary">
                Explore Suzuki
                <ArrowRight size={18} />
              </Link>

              <Link to="/test-ride" className="btn btn-outline-light">
                <CalendarDays size={18} />
                Book Test Ride
              </Link>
            </div>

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
            </div>
          </div>
        </div>

        {/* RIGHT PANE: KINETIC EV */}
        <div className="hero-split-pane kinetic-pane">
          <div
            ref={containerRef}
            className={`kinetic-yt-bg-wrap ${playerReady ? "is-ready" : ""}`}
            aria-hidden="true"
          />

          <div className="hero-split-pane-overlay kinetic-overlay" />

          <div className="hero-split-pane-inner">
            <div className="hero-badge kinetic-hero-badge">
              <Zap size={15} />
              <span>KINETIC WATTS &amp; VOLTS LTD. • EV ERA</span>
            </div>

            <h2>
              Electrify Your <br />
              <span className="kinetic-green-title">Kinetic EV Ride</span>
            </h2>

            <p>
              Carrying forward Kinetic India&apos;s 50-year legacy into smart electric
              mobility powered by AIS-156 certified Range-X LFP batteries.
            </p>

            <div className="hero-actions">
              <Link
                to="/vehicles?category=ELECTRIC&keyword=Kinetic"
                className="btn kinetic-btn-primary"
              >
                <Zap size={18} />
                Explore Kinetic EV
              </Link>

              <Link to="/test-ride" className="btn btn-outline-light">
                <CalendarDays size={18} />
                Book EV Test Ride
              </Link>
            </div>

            <div className="hero-quick-strip">
              <button
                type="button"
                className="kinetic-ctrl-btn"
                onClick={handleToggleMute}
                disabled={!playerReady}
                title={isMuted ? "Unmute Kinetic EV Film" : "Mute Kinetic EV Film"}
              >
                {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                <span>{isMuted ? "Unmute Kinetic" : "Mute Kinetic"}</span>
              </button>

              <a
                href={`https://youtu.be/${KINETIC_YT_VIDEO_ID}?t=${CLIP_START_SECONDS}`}
                target="_blank"
                rel="noopener noreferrer"
                className="kinetic-ctrl-btn"
              >
                <ExternalLink size={14} />
                <span>Watch Full Ad</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default KineticVideoShowcase;
