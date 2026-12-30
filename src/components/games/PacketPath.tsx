import { KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { Lightbulb, RotateCcw, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Packet Path: turn the tiles until the packet can travel from one end of the
 * network to the other. It has to pass the stops in order, so a route that gets
 * to the database without the WAF does not count. Every board is random, and is
 * built around a real route so it can always be solved.
 */

type Side = 0 | 1 | 2 | 3; // up, right, down, left
type Stop = { tag: string; name: string };
type Level = { name: string; from: string; to: string; cols: number; rows: number; min: number; stops: Stop[]; lesson: string };
type Tile = { sides: [Side, Side]; turn: number; answer: number | null; stop: number | null };
type Hop = { i: number; inn: Side; out: Side };

const WAF = { tag: "WAF", name: "Web firewall" };
const ALB = { tag: "ALB", name: "Load balancer" };

const LEVELS: Level[] = [
  {
    name: "Public website", from: "Internet", to: "Web server", cols: 4, rows: 3, min: 6,
    stops: [ALB],
    lesson: "Only the load balancer is public. The web server stays in a private subnet behind it.",
  },
  {
    name: "Safe database", from: "Internet", to: "Database", cols: 5, rows: 3, min: 9,
    stops: [WAF, ALB, { tag: "App", name: "App" }],
    lesson: "The firewall filters requests at the load balancer, and the database only accepts traffic from the app.",
  },
  {
    name: "Way out", from: "Private pod", to: "Docker Hub", cols: 5, rows: 4, min: 10,
    stops: [{ tag: "NAT", name: "NAT gateway" }, { tag: "IGW", name: "Internet gateway" }],
    lesson: "A private pod has no public address. It goes out through the NAT gateway, and nobody outside can open a connection back to it.",
  },
  {
    name: "Office to cloud", from: "Office", to: "Private app", cols: 6, rows: 4, min: 14,
    stops: [{ tag: "VPN", name: "Site-to-site VPN" }, { tag: "TGW", name: "Transit gateway" }, { tag: "FW", name: "Network firewall" }],
    lesson: "The VPN ends at the transit gateway, which sends the traffic through a firewall before it reaches the app.",
  },
  {
    name: "Full stack", from: "User", to: "Database", cols: 7, rows: 5, min: 19,
    stops: [{ tag: "CDN", name: "CloudFront" }, WAF, ALB, { tag: "EKS", name: "Kubernetes pods" }],
    lesson: "CloudFront answers from its cache when it can. Only the rest goes on to the firewall, the load balancer, the pods and the database.",
  },
];

const BEST_KEY = "packet-path-best";
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
const SIDE_NAME = ["up", "right", "down", "left"];
const rand = (n: number) => Math.floor(Math.random() * n);
const flip = (s: Side) => ((s + 2) % 4) as Side;
const facing = (t: Tile) => t.sides.map((s) => (s + t.turn) % 4) as [Side, Side];
const isStraight = (t: Tile) => (t.sides[0] + t.sides[1]) % 2 === 0;
const readBest = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY) || "{}");
  } catch {
    return {};
  }
};

/** clockwise turns until a tile sits the way the built-in route needs it */
const turnsLeft = (t: Tile) => {
  if (t.answer === null) return 0;
  const cycle = isStraight(t) ? 2 : 4;
  return (((t.answer - t.turn) % cycle) + cycle) % cycle;
};

/** a random walk from the top left to the bottom right that never crosses itself */
const walk = ({ cols, rows, min }: Level): number[] => {
  let longest: number[] = [];
  for (let tries = 0; tries < 3000 && longest.length < min; tries++) {
    const seen = new Set([0]);
    const path = [0];
    let at = 0;
    while (at !== cols * rows - 1) {
      const next = DX.flatMap((dx, s) => {
        const x = (at % cols) + dx;
        const y = Math.floor(at / cols) + DY[s];
        const i = y * cols + x;
        return x < 0 || y < 0 || x >= cols || y >= rows || seen.has(i) ? [] : [i];
      });
      if (!next.length) break;
      at = next[rand(next.length)];
      seen.add(at);
      path.push(at);
    }
    if (at === cols * rows - 1 && path.length > longest.length) longest = path;
  }
  return longest;
};

const deal = (level: Level): Tile[] => {
  const { cols, rows, stops } = level;
  const path = walk(level);
  const side = (a: number, b: number) => (b === a + 1 ? 1 : b === a - 1 ? 3 : b > a ? 2 : 0) as Side;
  const tiles: Tile[] = Array.from({ length: cols * rows }, () => ({
    sides: Math.random() < 0.4 ? [0, 2] : [0, 1],
    turn: rand(4),
    answer: null,
    stop: null,
  }));
  path.forEach((i, n) => {
    const inn: Side = n ? side(i, path[n - 1]) : 3;
    const out: Side = n < path.length - 1 ? side(i, path[n + 1]) : 1;
    const off = Math.random() < 0.15 ? 0 : (inn + out) % 2 === 0 ? 1 : 1 + rand(3);
    tiles[i] = { sides: [inn, out], turn: off, answer: 0, stop: null };
  });
  // the first tile always starts wrong, so no board opens already solved
  if (tiles[0].turn === 0) tiles[0].turn = 1;
  stops.forEach((_, s) => (tiles[path[Math.round(((s + 1) * (path.length - 1)) / (stops.length + 1))]].stop = s));
  return tiles;
};

/** follow the packet from the start for as long as the tiles line up */
const trace = (tiles: Tile[], { cols, rows }: Level): { hops: Hop[]; arrived: boolean } => {
  const hops: Hop[] = [];
  let x = 0;
  let y = 0;
  let inn: Side = 3;
  while (x >= 0 && y >= 0 && x < cols && y < rows && hops.length < tiles.length) {
    const i = y * cols + x;
    const f = facing(tiles[i]);
    if (!f.includes(inn)) return { hops, arrived: false };
    const out = f[0] === inn ? f[1] : f[0];
    hops.push({ i, inn, out });
    if (i === tiles.length - 1 && out === 1) return { hops, arrived: true };
    x += DX[out];
    y += DY[out];
    inn = flip(out);
  }
  return { hops, arrived: false };
};

const runColor = (t: number) => `color-mix(in oklab, var(--d1), var(--d3) ${Math.round(t * 100)}%)`;

/** the packet, running the finished route again and again */
const Packet = ({ track }: { track: string }) => {
  const path = useRef<SVGPathElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const length = path.current?.getTotalLength() ?? 0;
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      // six tiles a second, with a short rest at the end
      const at = path.current?.getPointAtLength(Math.min(length, (Math.max(0, now - began) * 0.006) % (length + 3)));
      if (at) dot.current?.setAttribute("transform", `translate(${at.x} ${at.y})`);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [track]);
  return (
    <>
      <path ref={path} d={track} fill="none" />
      <circle ref={dot} r=".13" fill="hsl(var(--foreground))" stroke="hsl(var(--card))" strokeWidth=".04" data-testid="packet" />
    </>
  );
};

const PacketPath = () => {
  const [lv, setLv] = useState(0);
  const [tiles, setTiles] = useState<Tile[]>(() => deal(LEVELS[0]));
  const [turns, setTurns] = useState(0);
  const [best, setBest] = useState(readBest);
  const [focus, setFocus] = useState(0);
  const board = useRef<HTMLDivElement>(null);
  const level = LEVELS[lv];
  const { cols, rows, stops } = level;

  const { hops, arrived } = useMemo(() => trace(tiles, level), [tiles, level]);
  const passed = hops.map((h) => tiles[h.i].stop).filter((s): s is number => s !== null);
  const inOrder = passed.every((s, n) => s === n);
  const solved = arrived && inOrder && passed.length === stops.length;
  const lit = new Map(hops.map((h, n) => [h.i, n]));
  const missed = stops.find((_, s) => !passed.includes(s));

  const start = (n: number) => {
    setLv(n);
    setTiles(deal(LEVELS[n]));
    setTurns(0);
    setFocus(0);
  };

  const apply = (next: Tile[], added: number) => {
    const total = turns + added;
    setTiles(next);
    setTurns(total);
    const end = trace(next, level);
    const seen = end.hops.map((h) => next[h.i].stop).filter((s) => s !== null);
    if (end.arrived && seen.length === stops.length && seen.every((s, n) => s === n) && total < (best[lv] ?? Infinity)) {
      const nextBest = { ...best, [lv]: total };
      setBest(nextBest);
      try {
        localStorage.setItem(BEST_KEY, JSON.stringify(nextBest));
      } catch {
        /* storage blocked */
      }
    }
  };

  const rotate = (i: number) => {
    if (!solved) apply(tiles.map((t, n) => (n === i ? { ...t, turn: t.turn + 1 } : t)), 1);
  };

  /** put the next wrong tile of the built-in route in place; it costs the turns it takes */
  const hint = () => {
    let at = 0;
    let inn: Side = 3;
    for (let n = 0; n < tiles.length; n++) {
      const need = turnsLeft(tiles[at]);
      if (need) {
        const target = at;
        apply(tiles.map((t, k) => (k === target ? { ...t, turn: t.turn + need } : t)), need);
        return;
      }
      const f = facing(tiles[at]);
      const out = f[0] === inn ? f[1] : f[0];
      at += DX[out] + DY[out] * cols;
      inn = flip(out);
    }
  };

  const onKey = (e: KeyboardEvent, i: number) => {
    const s = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].indexOf(e.key);
    if (s < 0) return;
    e.preventDefault();
    const x = (i % cols) + DX[s];
    const y = Math.floor(i / cols) + DY[s];
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    setFocus(y * cols + x);
    board.current?.querySelectorAll<HTMLButtonElement>("button")[y * cols + x]?.focus();
  };

  const status = solved
    ? `Delivered in ${turns} turns.`
    : arrived
      ? missed
        ? `It arrived, but it skipped the ${missed.name}.`
        : "It arrived, but the stops are in the wrong order."
      : "Turn the tiles to build the route.";

  // the packet's track, in tiles, with half a tile of cable at each end
  const track =
    "M0 .5" +
    hops.map((h) => {
      const x = (h.i % cols) + 1;
      const y = Math.floor(h.i / cols) + 0.5;
      return ` L${x} ${y} L${x + DX[h.out] / 2} ${y + DY[h.out] / 2}`;
    }).join("") +
    ` L${cols + 1} ${rows - 0.5}`;

  const cable = (on: boolean, color: string) => (
    <svg viewBox="0 0 50 100" className="w-full h-full" aria-hidden="true">
      {[7, 21.5, 36].map((x) => (
        <circle key={x} cx={x} cy="50" r={on ? 6 : 4} fill={on ? color : "hsl(var(--input))"} />
      ))}
    </svg>
  );

  return (
    <div className="max-w-[760px] mx-auto">
      <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Levels">
        {LEVELS.map((l, n) => (
          <button
            key={l.name}
            type="button"
            onClick={() => start(n)}
            aria-pressed={n === lv}
            className={cn(
              "h-10 px-4 rounded-full border text-[15px] font-medium transition-colors",
              n === lv ? "bg-primary border-primary text-primary-foreground" : "border-border hover:border-foreground/50"
            )}
          >
            {n + 1}. {l.name}
          </button>
        ))}
      </div>

      <div className="panel p-4 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <p className={cn("text-[18px] font-semibold", solved ? "text-ok" : arrived && "text-bad")} aria-live="polite" data-testid="packet-status">
            {status}
          </p>
          <span className="text-[15px] text-muted-foreground tabular-nums">
            {turns} turns{best[lv] !== undefined && `, best ${best[lv]}`}
          </span>
        </div>
        <ol className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[15px]" aria-label="Stops, in order">
          {stops.map((s, n) => {
            const on = inOrder && passed.includes(n);
            return (
              <li key={s.tag} className={cn("inline-flex items-center gap-2", on ? "text-foreground" : "text-muted-foreground")}>
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: on ? "var(--d2)" : "var(--d-off)" }} />
                {s.name === s.tag ? s.name : `${s.name} (${s.tag})`}
                {on && <span className="sr-only">passed</span>}
              </li>
            );
          })}
        </ol>

        <div className="mt-6 mx-auto" style={{ maxWidth: (cols + 1) * 92 }}>
        <div className="text-[15px] font-semibold">{level.from}</div>
        <div
          ref={board}
          role="group"
          aria-label={`Network from ${level.from} to ${level.to}. Arrow keys move, Enter turns a tile.`}
          className="relative my-2 grid"
          style={{ gridTemplateColumns: `.5fr repeat(${cols}, 1fr) .5fr` }}
        >
          <div style={{ gridColumn: 1, gridRow: 1 }}>{cable(true, "var(--d1)")}</div>
          <div style={{ gridColumn: cols + 2, gridRow: rows }}>{cable(solved, "var(--d3)")}</div>
          {tiles.map((t, i) => {
            const n = lit.get(i);
            const color = n === undefined ? "hsl(var(--input))" : runColor(Math.min(1, n / (solved ? hops.length - 1 : level.min)));
            const stop = t.stop === null ? null : stops[t.stop];
            const f = facing(t);
            return (
              <button
                key={`${lv}-${i}`}
                type="button"
                tabIndex={i === focus ? 0 : -1}
                onFocus={() => setFocus(i)}
                onKeyDown={(e) => onKey(e, i)}
                onClick={() => rotate(i)}
                aria-label={`Row ${Math.floor(i / cols) + 1}, column ${(i % cols) + 1}${stop ? `, ${stop.name}` : ""}: ${SIDE_NAME[f[0]]} to ${SIDE_NAME[f[1]]}${n === undefined ? "" : ", connected"}`}
                className="group relative aspect-square touch-manipulation focus-visible:outline-none"
                style={{ gridColumn: (i % cols) + 2, gridRow: Math.floor(i / cols) + 1 }}
              >
                <span
                  className={cn(
                    "absolute inset-[4%] rounded-[18%] border transition-colors group-focus-visible:ring-2 group-focus-visible:ring-ring",
                    stop ? "bg-accent border-primary/40" : "bg-secondary/70 border-transparent",
                    !solved && "group-hover:border-foreground/40"
                  )}
                />
                <svg
                  viewBox="0 0 100 100"
                  className="absolute inset-0 w-full h-full transition-transform duration-200 motion-reduce:transition-none"
                  style={{ transform: `rotate(${t.turn * 90}deg)` }}
                  aria-hidden="true"
                >
                  <circle cx="50" cy="50" r={n === undefined ? 4 : 6} fill={color} />
                  {t.sides.flatMap((s) =>
                    [14.3, 28.6, 42.9].map((d) => (
                      <circle key={`${s}-${d}`} cx={50 + DX[s] * d} cy={50 + DY[s] * d} r={n === undefined ? 4 : 6} fill={color} />
                    ))
                  )}
                </svg>
                {stop && (
                  <span className="absolute inset-0 grid place-items-center">
                    <span className="rounded-full bg-foreground text-background px-1.5 sm:px-2.5 py-0.5 text-[12px] sm:text-[14px] font-semibold leading-tight">
                      {stop.tag}
                    </span>
                  </span>
                )}
              </button>
            );
          })}
          {solved && (
            <svg viewBox={`0 0 ${cols + 1} ${rows}`} className="absolute inset-0 w-full h-full overflow-visible pointer-events-none motion-reduce:hidden" aria-hidden="true">
              <Packet track={track} />
            </svg>
          )}
        </div>
        <div className="text-right text-[15px] font-semibold">{level.to}</div>
        </div>

        {solved && <p className="mt-5 text-[17px] leading-relaxed animate-fade-in">{level.lesson}</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          {solved ? (
            <>
              <button type="button" onClick={() => start((lv + 1) % LEVELS.length)} className="btn-primary">
                {lv + 1 < LEVELS.length ? `Next: ${LEVELS[lv + 1].name}` : "Back to level 1"} <ArrowRight className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => start(lv)} className="btn-ghost">
                <RotateCcw className="w-4 h-4" /> New board
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={hint} className="btn-ghost">
                <Lightbulb className="w-4 h-4" /> Hint
              </button>
              <button type="button" onClick={() => start(lv)} className="btn-ghost">
                <RotateCcw className="w-4 h-4" /> New board
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PacketPath;
