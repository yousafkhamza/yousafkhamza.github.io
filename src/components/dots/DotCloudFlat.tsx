import { MutableRefObject, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { shape, ShapeId } from "@/components/dots/shapes";

/**
 * The plain 2D version, used when the browser has no WebGL (see DotCloud.tsx).
 *
 * One cloud of dots that turns from shape to shape. `progress` runs from 0 to
 * shapes.length - 1 and is read every frame, so the page can drive it by scroll
 * without re-rendering. It stops drawing when off screen, and with "reduce motion"
 * it draws still pictures instead of spinning.
 */
export interface DotCloudProps {
  shapes: ShapeId[];
  progress?: MutableRefObject<number>;
  /** where the cloud sits in the canvas, 0..1, on wide and narrow screens */
  centre?: { wide: [number, number]; narrow: [number, number] };
  /** size as a share of the canvas: [of height, of width] */
  scale?: { wide: [number, number]; narrow: [number, number] };
  /** 3D only: it can be spun by hand / someone just did */
  onReady?: () => void;
  onSpin?: () => void;
  className?: string;
}

const BANDS = 12;
const FLAT: ShapeId[] = ["helm", "at", "chat", "pad"];
const smooth = (f: number) => f * f * (3 - 2 * f);

const DotCloudFlat = ({
  shapes,
  progress,
  centre = { wide: [0.5, 0.5], narrow: [0.5, 0.5] },
  scale = { wide: [0.36, 0.36], narrow: [0.36, 0.36] },
  className,
}: DotCloudProps) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const cfg = useRef({ centre, scale });
  cfg.current = { centre, scale };
  const key = shapes.join();

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const ids = key.split(",") as ShapeId[];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const n = window.innerWidth < 760 ? 2400 : ids.length > 1 ? 5200 : 3600;
    const sets = ids.map((id) => shape(id, n));
    const pos = sets[0].slice();
    const seed = Float32Array.from({ length: n }, (_, i) => (Math.sin(i * 12.9898) * 43758.5453) % 1).map(Math.abs);
    const mouse = { x: -999, y: -999 };
    const bands: number[][] = Array.from({ length: BANDS }, () => []);
    let W = 0, H = 0, raf = 0, visible = false, first = true;

    const draw = (ms: number) => {
      const calm = still.matches;
      const t = ms / 1000;
      const dark = document.documentElement.classList.contains("dark");
      const wide = W >= 760;
      const c = cfg.current.centre[wide ? "wide" : "narrow"];
      const k = cfg.current.scale[wide ? "wide" : "narrow"];
      const S = Math.min(H * k[0], W * k[1]);
      const cx = W * c[0], cy = H * c[1];

      const last = sets.length - 1;
      const p = Math.max(0, Math.min(last, progress?.current ?? 0));
      const a = Math.min(Math.max(0, last - 1), Math.floor(p));
      const e = last ? smooth(Math.max(0, Math.min(1, (p - a - 0.25) * 2))) : 0;
      const A = sets[a], B = sets[Math.min(last, a + 1)];
      const spread = Math.sin(e * Math.PI);
      // flat drawings sway so they stay readable; solid ones turn all the way round
      const flat = FLAT.includes(ids[Math.round(p)]);
      const ang = calm ? (flat ? 0.25 : 0.5) : flat ? Math.sin(t * 0.5) * 0.42 : t * 0.26;
      const ca = Math.cos(ang), sa = Math.sin(ang);

      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < BANDS; i++) bands[i].length = 0;
      for (let i = 0; i < n; i++) {
        const j = i * 3;
        const burst = spread * (seed[i] - 0.5) * 1.5;
        const ease = calm || first ? 1 : 0.07 + seed[i] * 0.09;
        for (let d = 0; d < 3; d++) {
          const goal = A[j + d] + (B[j + d] - A[j + d]) * e + burst * (d === 1 ? 0.6 : 1);
          pos[j + d] += (goal - pos[j + d]) * ease;
        }
        const x = pos[j] * ca - pos[j + 2] * sa;
        const z = pos[j] * sa + pos[j + 2] * ca;
        const y = pos[j + 1];
        const pr = 3.4 / (3.4 - z);
        let X = cx + x * S * pr, Y = cy - y * S * pr;
        const dx = X - mouse.x, dy = Y - mouse.y;
        const q = Math.sqrt(dx * dx + dy * dy);
        if (q < 90 && q > 0) {
          X += (dx / q) * (90 - q) * 0.45;
          Y += (dy / q) * (90 - q) * 0.45;
        }
        const r = Math.max(0.7, (z + 1.8) * 0.0042 * S);
        bands[Math.max(0, Math.min(BANDS - 1, Math.floor(((y + 1.3) / 2.6) * BANDS)))].push(X, Y, r);
      }
      first = false;
      // violet at the bottom, pink, then peach at the top; deeper blues on the light theme
      for (let i = 0; i < BANDS; i++) {
        const l = bands[i];
        ctx.fillStyle = dark ? `hsl(${250 + i * 11.5} 80% ${70 + i * 0.7}%)` : `hsl(${250 + i * 8} 62% ${52 - i * 0.6}%)`;
        ctx.beginPath();
        for (let m = 0; m < l.length; m += 3) {
          ctx.moveTo(l[m] + l[m + 2], l[m + 1]);
          ctx.arc(l[m], l[m + 1], l[m + 2], 0, 6.2832);
        }
        ctx.fill();
      }
    };

    const loop = (ms: number) => {
      raf = 0;
      if (!visible || !W) return;
      draw(ms);
      if (!still.matches) raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!raf && visible) raf = requestAnimationFrame(loop);
    };
    const size = () => {
      const r = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = Math.round(W * r);
      cv.height = Math.round(H * r);
      ctx.setTransform(r, 0, 0, r, 0, 0);
      kick();
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerType !== "mouse" || !visible) return;
      const b = cv.getBoundingClientRect();
      mouse.x = ev.clientX - b.left;
      mouse.y = ev.clientY - b.top;
    };

    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      kick();
    });
    io.observe(cv);
    // only matter when standing still: repaint on scroll and on a theme change
    const mo = new MutationObserver(kick);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    still.addEventListener("change", kick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("pointermove", move);
      still.removeEventListener("change", kick);
    };
  }, [key, progress]);

  return <canvas ref={ref} aria-hidden="true" className={cn("block w-full h-full", className)} />;
};

export default DotCloudFlat;
