import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Volume2, VolumeX, Zap, ExternalLink } from "lucide-react";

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
    <section id="kinetic-ev-showcase" className="hero-section kinetic-video-section">
      <div
        ref={containerRef}
        className={`kinetic-yt-bg-wrap ${playerReady ? "is-ready" : ""}`}
        aria-hidden="true"
      />

      <div className="kinetic-video-overlay" />

      <div className="container">
        <div className="hero-content">
          <div className="hero-text">
            <div className="hero-badge kinetic-hero-badge">
              <Zap size={15} />
              <span>KINETIC WATTS &amp; VOLTS LTD. • NOW IN GUNA</span>
            </div>

            <h1>
              Electrify Every Ride <br />
              <span className="kinetic-green-title">Kinetic EV Era</span>
            </h1>

            <p>
              Carrying forward Kinetic India&apos;s 50-year legacy into smart electric mobility —
              powered by AIS-156 certified Range-X LFP batteries, regenerative tech, and Made-in-India reliability.
            </p>

            <div className="hero-actions">
              <Link to="/vehicles?category=ELECTRIC&keyword=Kinetic" className="btn kinetic-btn-primary">
                Explore Kinetic EV
                <ArrowRight size={18} />
              </Link>

              <Link to="/test-ride" className="btn btn-outline-light">
                <CalendarDays size={18} />
                Book EV Test Ride
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="kinetic-video-controls">
        <button
          type="button"
          className="kinetic-ctrl-btn"
          onClick={handleToggleMute}
          disabled={!playerReady}
          title={isMuted ? "Unmute Kinetic EV Film" : "Mute Kinetic EV Film"}
        >
          {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          <span>{isMuted ? "Unmute Video" : "Mute Video"}</span>
        </button>

        <a
          href={`https://youtu.be/${KINETIC_YT_VIDEO_ID}?t=${CLIP_START_SECONDS}`}
          target="_blank"
          rel="noopener noreferrer"
          className="kinetic-ctrl-btn"
        >
          <ExternalLink size={14} />
          <span>Watch on YouTube</span>
        </a>
      </div>
    </section>
  );
};

export default KineticVideoShowcase;
