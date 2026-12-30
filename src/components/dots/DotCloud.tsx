import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import DotCloudFlat, { DotCloudProps } from "@/components/dots/DotCloudFlat";
import { shape, ShapeId } from "@/components/dots/shapes";
import { FRAG, VERT } from "@/components/dots/shaders";

/**
 * One cloud of 3D dots that turns from shape to shape. `progress` runs from 0 to
 * shapes.length - 1 and is read every frame, so the page can drive it by scroll
 * without re-rendering. The camera follows the pointer, dragging spins the shape and
 * a click sends a ripple through it. On a phone the dots part around a finger, a sideways
 * swipe spins, and an up or down swipe always scrolls the page. It stops drawing when off screen, draws still
 * pictures with "reduce motion", and falls back to the 2D version without WebGL.
 */
const TYPE: Record<ShapeId, number> = { rack: 0, helm: 1, core: 2, tower: 3, at: 4, chat: 5, pad: 6 };
/** flat drawings sway so they stay readable; solid ones turn all the way round */
const FLAT: ShapeId[] = ["helm", "at", "chat", "pad"];
const UNIFORMS = [
  "uRes", "uCentre", "uMouse", "uShockAt", "uS", "uDpr", "uT", "uE", "uIn", "uAngA", "uAngB",
  "uYaw", "uPitch", "uShock", "uTypeA", "uTypeB", "uMode", "uFloor", "uReach", "uPush", "uDark", "uBg",
] as const;

const FLOOR = (() => {
  const out: number[] = [];
  for (let r = 1; r < 19; r++) {
    const m = r * 6;
    for (let i = 0; i < m; i++) out.push(Math.cos((i / m) * 6.2832) * r * 0.115, 0, Math.sin((i / m) * 6.2832) * r * 0.115);
  }
  return new Float32Array(out);
})();

const build = (gl: WebGLRenderingContext) => {
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(prog);
  return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
};

const Cloud3D = ({
  shapes,
  progress,
  centre = { wide: [0.5, 0.5], narrow: [0.5, 0.5] },
  scale = { wide: [0.32, 0.32], narrow: [0.3, 0.3] },
  className,
  onReady,
  onSpin,
  onFail,
}: DotCloudProps & { onFail: () => void }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const cfg = useRef({ centre, scale, onSpin, onReady, onFail });
  cfg.current = { centre, scale, onSpin, onReady, onFail };
  const key = shapes.join();

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const gl = cv.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
    const prog = gl && !gl.isContextLost() ? build(gl) : null;
    if (!gl || !prog) {
      cfg.current.onFail();
      return;
    }
    gl.useProgram(prog);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const u = Object.fromEntries(UNIFORMS.map((k) => [k, gl.getUniformLocation(prog, k)])) as Record<
      (typeof UNIFORMS)[number],
      WebGLUniformLocation | null
    >;
    const aA = gl.getAttribLocation(prog, "aA");
    const aB = gl.getAttribLocation(prog, "aB");
    const aSeed = gl.getAttribLocation(prog, "aSeed");

    const ids = key.split(",") as ShapeId[];
    const last = ids.length - 1;
    const n = window.innerWidth < 760 ? 3200 : ids.length > 1 ? 6400 : 5000;
    const made: WebGLBuffer[] = [];
    const buffer = (data: Float32Array) => {
      const b = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      made.push(b);
      return b;
    };
    const sets = ids.map((id) => buffer(shape(id, n)));
    const seeds = buffer(Float32Array.from({ length: n }, (_, i) => Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1)));
    const floor = buffer(FLOOR);
    const attr = (loc: number, b: WebGLBuffer, size: number) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const touch = window.matchMedia("(hover: none)").matches;
    if (!still.matches) cfg.current.onReady?.();
    const mouse = { x: -999, y: -999, nx: 0, ny: 0 };
    const cam = { yaw: 0, pitch: 0, spinX: 0, spinY: 0, vx: 0, vy: 0 };
    const shock = { x: 0, y: 0, at: -1 };
    let drag: { x: number; y: number; far: number; at: number } | null = null;
    // how hard the pointer presses the dots apart right now, 0..1, eased in and out
    let press = 0;
    // what touched the shape last, not what the device claims: laptops can have touch screens too
    let finger = touch;
    let over = false, letGo = 0;
    let W = 0, H = 0, dpr = 1, raf = 0, visible = false;
    let time = 0, prev = 0, intro = 0, at = progress?.current ?? 0, scrolled = window.scrollY, lean = 0;

    const draw = (ms: number) => {
      const calm = still.matches;
      const dt = Math.min(0.05, prev ? (ms - prev) / 1000 : 0.016);
      prev = ms;
      const follow = (rate: number) => (calm ? 1 : 1 - Math.exp(-dt * rate));
      time = calm ? 2 : time + dt;
      intro = calm ? 1 : Math.min(1, intro + dt / 1.5);

      const goal = Math.max(0, Math.min(last, progress?.current ?? 0));
      at += (goal - at) * follow(9);
      const a = Math.min(Math.max(0, last - 1), Math.floor(at + 1e-4));
      const b = Math.min(last, a + 1);
      const e = last ? Math.max(0, Math.min(1, (at - a - 0.2) / 0.6)) : 0;
      const turn = (id: ShapeId) => (calm ? (FLAT.includes(id) ? 0.3 : 0.5) : FLAT.includes(id) ? Math.sin(time * 0.5) * 0.45 : time * 0.26);

      // the camera leans with the pointer and with fast scrolling; a spin slows down and settles
      const y = window.scrollY;
      lean += (Math.max(-0.3, Math.min(0.3, (y - scrolled) * 0.012)) - lean) * follow(6);
      scrolled = y;
      if (!drag) {
        cam.spinX += cam.vx * dt;
        cam.spinY += cam.vy * dt;
        // after a finger lets go, the shape is back the way it was within two seconds
        letGo += dt;
        const home = finger && letGo > 0.45;
        cam.vx *= Math.exp(-dt * (home ? 9 : 1.6));
        cam.vy *= Math.exp(-dt * 3);
        cam.spinY *= Math.exp(-dt * 1.4);
        if (home || Math.abs(cam.vx) < 0.2) cam.spinX += (Math.round(cam.spinX / 6.2832) * 6.2832 - cam.spinX) * follow(home ? 3.6 : 0.7);
      }
      // no mouse (phones, tablets): the camera drifts by itself
      const nx = touch ? Math.sin(time * 0.45) * 0.6 : mouse.nx;
      const ny = touch ? Math.sin(time * 0.31) * 0.4 : mouse.ny;
      cam.yaw += ((calm ? 0 : nx * 0.42) - cam.yaw) * follow(4);
      cam.pitch += ((calm ? 0 : ny * 0.2) - cam.pitch) * follow(4);
      if (shock.at >= 0 && (shock.at += dt / 1.1) > 1) shock.at = -1;

      // a finger hides what is under it, so it pushes harder than the mouse; the reach follows the size of the shape
      const pressing = finger ? !!drag : over && !drag;
      press += ((pressing ? 1 : 0) - press) * follow(pressing ? 9 : 4);

      const dark = document.documentElement.classList.contains("dark");
      const wide = W >= 760;
      const c = cfg.current.centre[wide ? "wide" : "narrow"];
      const k = cfg.current.scale[wide ? "wide" : "narrow"];

      gl.viewport(0, 0, cv.width, cv.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform2f(u.uCentre, W * c[0], H * c[1]);
      gl.uniform2f(u.uMouse, mouse.x, mouse.y);
      gl.uniform2f(u.uShockAt, shock.x, shock.y);
      const S = Math.min(H * k[0], W * k[1]);
      gl.uniform1f(u.uS, S);
      gl.uniform1f(u.uReach, finger ? Math.max(38, Math.min(110, S * 0.66)) : 90);
      gl.uniform1f(u.uPush, finger ? press * 0.54 : press * 0.4);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform1f(u.uT, time);
      gl.uniform1f(u.uE, e);
      gl.uniform1f(u.uIn, intro);
      gl.uniform1f(u.uAngA, turn(ids[a]));
      gl.uniform1f(u.uAngB, turn(ids[b]));
      gl.uniform1f(u.uYaw, cam.yaw + cam.spinX);
      gl.uniform1f(u.uPitch, -0.24 - cam.pitch - cam.spinY - lean);
      gl.uniform1f(u.uShock, shock.at);
      gl.uniform1f(u.uTypeA, TYPE[ids[a]]);
      gl.uniform1f(u.uTypeB, TYPE[ids[b]]);
      gl.uniform1f(u.uFloor, wide ? 2 : 1.45);
      gl.uniform1f(u.uDark, dark ? 1 : 0);
      // --background of each theme
      if (dark) gl.uniform3f(u.uBg, 0.045, 0.049, 0.075);
      else gl.uniform3f(u.uBg, 0.965, 0.962, 0.978);

      attr(aSeed, seeds, 1);
      const pass = (mode: number, A: WebGLBuffer, B: WebGLBuffer, count: number) => {
        gl.uniform1f(u.uMode, mode);
        attr(aA, A, 3);
        attr(aB, B, 3);
        gl.drawArrays(gl.POINTS, 0, count);
      };
      pass(1, floor, floor, FLOOR.length / 3);
      pass(0, sets[a], sets[b], n);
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
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      kick();
    };

    const move = (ev: PointerEvent) => {
      if (!visible) return;
      const box = cv.getBoundingClientRect();
      if (drag) {
        const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
        drag.far += Math.abs(dx) + Math.abs(dy);
        if (drag.far > 12) cfg.current.onSpin?.();
        drag.x = ev.clientX;
        drag.y = ev.clientY;
        // screen right = turn right; a finger only turns sideways so the page can still scroll
        cam.spinX -= dx * 0.009;
        cam.vx = -dx * 0.42;
        if (ev.pointerType === "mouse") {
          cam.spinY = Math.max(-0.7, Math.min(0.7, cam.spinY + dy * 0.005));
          cam.vy = 0;
        }
      }
      if (ev.pointerType !== "mouse") {
        if (drag) {
          mouse.x = ev.clientX - box.left;
          mouse.y = ev.clientY - box.top;
        }
        return;
      }
      finger = false;
      over = true;
      mouse.x = ev.clientX - box.left;
      mouse.y = ev.clientY - box.top;
      mouse.nx = -((ev.clientX / window.innerWidth) * 2 - 1);
      mouse.ny = (ev.clientY / window.innerHeight) * 2 - 1;
    };
    const down = (ev: PointerEvent) => {
      if (still.matches || ev.button !== 0) return;
      finger = ev.pointerType !== "mouse";
      drag = { x: ev.clientX, y: ev.clientY, far: 0, at: ev.timeStamp };
      if (finger) {
        const box = cv.getBoundingClientRect();
        mouse.x = ev.clientX - box.left;
        mouse.y = ev.clientY - box.top;
      }
      cam.vx = 0;
      cv.setPointerCapture(ev.pointerId);
      cv.style.cursor = "grabbing";
    };
    const up = (ev: PointerEvent) => {
      if (!drag) return;
      // a quick tap or click sends the ripple; holding a finger down does not
      if (ev.type === "pointerup" && drag.far < 6 && (!finger || ev.timeStamp - drag.at < 280)) {
        const box = cv.getBoundingClientRect();
        Object.assign(shock, { x: ev.clientX - box.left, y: ev.clientY - box.top, at: 0 });
      }
      drag = null;
      letGo = 0;
      cv.style.cursor = "";
    };
    const leave = () => {
      over = false;
    };
    const lost = (ev: Event) => {
      ev.preventDefault();
      cfg.current.onFail();
    };

    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      prev = 0;
      scrolled = window.scrollY;
      kick();
    });
    io.observe(cv);
    // only matter when standing still: repaint on scroll and on a theme change
    const mo = new MutationObserver(kick);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("webglcontextlost", lost);
    still.addEventListener("change", kick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
      cv.removeEventListener("webglcontextlost", lost);
      still.removeEventListener("change", kick);
      made.forEach((b) => gl.deleteBuffer(b));
      gl.deleteProgram(prog);
    };
  }, [key, progress]);

  return <canvas ref={ref} aria-hidden="true" className={cn("block w-full h-full touch-pan-y select-none [-webkit-touch-callout:none] cursor-grab", className)} />;
};

const DotCloud = (props: DotCloudProps) => {
  const [flat, setFlat] = useState(false);
  return flat ? <DotCloudFlat {...props} /> : <Cloud3D {...props} onFail={() => setFlat(true)} />;
};

export default DotCloud;
