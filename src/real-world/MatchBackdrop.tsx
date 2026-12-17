import { useEffect, useRef, useState } from "react";

// Recorded footage is presentation only. It never supplies game state or results.
export default function MatchBackdrop() {
  const [failed, setFailed] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (failed) return;
    const element = video.current;
    if (!element) return;
    let disposed = false;
    const play = () => {
      if (document.hidden) return;
      element.muted = true;
      void element.play().catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        if (!disposed && !document.hidden) setFailed(true);
      });
    };
    const visibility = () => (document.hidden ? element.pause() : play());
    document.addEventListener("visibilitychange", visibility);
    const timeout = window.setTimeout(() => {
      if (element.readyState < 2 && !disposed) setFailed(true);
    }, 20000);
    play();
    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      element.pause();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [failed]);
  return failed ? (
    <iframe
      className="stadium-backdrop"
      src="/football/?attract=1"
      title="Live 3D ADIGUN stadium"
      tabIndex={-1}
      aria-hidden="true"
    />
  ) : (
    <video
      ref={video}
      className="stadium-backdrop recorded-match-backdrop"
      src="/football/footage/samsunspor-bandirmaspor-2023.mp4"
      poster="/football/footage/samsunspor-bandirmaspor-2023.jpg"
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      tabIndex={-1}
      aria-hidden="true"
      onError={() => setFailed(true)}
    />
  );
}
