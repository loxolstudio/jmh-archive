import { useEffect, useState, type RefObject } from "react";

/** True once the element is within `margin` of the screen, and false again when it leaves. */
export function useNearScreen(ref: RefObject<HTMLElement | null>, margin = "0px") {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([entry]) => setNear(entry?.isIntersecting ?? false), {
      rootMargin: margin,
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref, margin]);
  return near;
}

/** Phones, either way up, and tablets held upright. Kept the same in styles.css. */
const HANDHELD = "(max-width: 767px), (pointer: coarse) and (max-width: 1023px)";

let webgl: boolean | undefined;

/** Opening a graphics context is slow on a phone, so the answer is kept. */
function hasWebgl() {
  if (webgl !== undefined) return webgl;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    webgl = Boolean(gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webgl = false;
  }
  return webgl;
}

/** What this browser can show. `null` until we are in one. */
export function useStageSupport() {
  const [support, setSupport] = useState<{ webgl: boolean; still: boolean; phone: boolean } | null>(
    null,
  );
  useEffect(() => {
    setSupport({
      webgl: hasWebgl(),
      phone: window.matchMedia(HANDHELD).matches,
      still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
  }, []);
  return support;
}

/** Runs `read` once per frame while the page scrolls or resizes. */
export function useScrollFrame(read: () => void) {
  useEffect(() => {
    let frame = 0;
    const queue = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };
    queue();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [read]);
}
