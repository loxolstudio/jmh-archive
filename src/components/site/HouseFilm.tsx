import { useCallback, useEffect, useRef, useState } from "react";
import film from "@/assets/house-film.mp4.asset.json";
import still0 from "@/assets/house-0.webp.asset.json";
import still1 from "@/assets/house-1.webp.asset.json";
import still2 from "@/assets/house-2.webp.asset.json";
import still3 from "@/assets/house-3.webp.asset.json";
import still4 from "@/assets/house-4.webp.asset.json";
import still5 from "@/assets/house-5.webp.asset.json";
import { resolveAssetUrl } from "@/lib/assets";
import { cn } from "@/lib/utils";

const STILLS = [still0, still1, still2, still3, still4, still5];
/** Seconds of film for each job. It rests at the end of each one. */
const SCENE = 2.5;

/**
 * The house for phones: the 3D model, filmed. Scrolling on plays the next scene;
 * scrolling back, or a phone that won't play it, gets the photo of that moment.
 */
export function HouseFilm({ step, still }: { step: number; still: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const target = useRef(0);
  const playable = useRef(false);
  const [filming, setFilming] = useState(false);

  /** Goes straight to where the film should be, behind the photo. */
  const park = useCallback(() => {
    const v = video.current;
    if (!v) return;
    v.pause();
    v.currentTime = target.current;
  }, []);

  // phones only fetch and decode a film that has been told to play
  useEffect(() => {
    const v = video.current;
    if (!v || still) return;
    v.muted = true;
    v.play().then(
      () => {
        playable.current = true;
        park();
      },
      () => {},
    );
  }, [still, park]);

  useEffect(() => {
    const v = video.current;
    target.current = (step + 1) * SCENE;
    if (!v || !playable.current) return;
    const ahead = target.current - v.currentTime;
    if (Math.abs(ahead) < 0.05) return;
    if (ahead < 0) {
      setFilming(false);
      const faded = setTimeout(park, 350);
      return () => clearTimeout(faded);
    }
    let frame = 0;
    const watch = () => {
      if (v.currentTime >= target.current - 0.02) v.pause();
      else frame = requestAnimationFrame(watch);
    };
    v.playbackRate = Math.min(3, Math.max(1, ahead / SCENE));
    v.play().then(
      () => setFilming(true),
      () => setFilming(false),
    );
    frame = requestAnimationFrame(watch);
    return () => cancelAnimationFrame(frame);
  }, [step, park]);

  return (
    <div aria-hidden className="absolute inset-0">
      {STILLS.map((s, i) => (
        <img
          key={s.url}
          src={resolveAssetUrl(s.url)}
          alt=""
          width={840}
          height={720}
          decoding="async"
          className={cn(
            "absolute inset-0 size-full object-cover landscape:object-contain md:object-contain transition-opacity duration-300",
            i === step + 1 ? "opacity-100" : "opacity-0",
          )}
        />
      ))}
      {!still && (
        <video
          ref={video}
          src={resolveAssetUrl(film.url)}
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          onSeeked={() => setFilming(true)}
          className={cn(
            "absolute inset-0 size-full object-cover landscape:object-contain md:object-contain",
            filming ? "opacity-100" : "opacity-0",
          )}
        />
      )}
      <div className="absolute inset-x-0 top-0 h-6 bg-linear-to-b from-background to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-background to-transparent" />
    </div>
  );
}
