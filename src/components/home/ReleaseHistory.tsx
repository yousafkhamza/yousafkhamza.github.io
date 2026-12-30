import { KeyboardEvent, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { experiences } from "@/data/experience";
import { cn } from "@/lib/utils";

const toMonths = (iso: string) => {
  const [y, m] = iso.split("-").map(Number);
  return y * 12 + (m - 1);
};
const thisMonth = () => {
  const d = new Date();
  return d.getFullYear() * 12 + d.getMonth();
};

const START = toMonths(experiences[experiences.length - 1].start);
const STEP = 10;

/** one role on the shared month axis: lit dots for the months I was there */
const MonthRow = ({ id, from, to, total, on }: { id: string; from: number; to: number; total: number; on: boolean }) => (
  <svg viewBox={`0 0 ${total * STEP} ${STEP}`} className="block w-full h-auto overflow-visible" aria-hidden="true">
    <defs>
      <linearGradient id={`run-${id}`} gradientUnits="userSpaceOnUse" x1="0" x2={total * STEP} y1="0" y2="0">
        <stop offset="0" stopColor="var(--d1)" />
        <stop offset="0.55" stopColor="var(--d2)" />
        <stop offset="1" stopColor="var(--d3)" />
      </linearGradient>
    </defs>
    {Array.from({ length: total }, (_, i) => {
      const lit = i >= from && i <= to;
      return (
        <circle
          key={i}
          className={lit ? "pop" : undefined}
          style={lit ? { animationDelay: `${i * 11}ms` } : undefined}
          cx={i * STEP + STEP / 2}
          cy={STEP / 2}
          r={lit ? (on ? 4.6 : 3.4) : 1.1}
          fill={lit ? `url(#run-${id})` : "var(--d-off)"}
          opacity={lit && !on ? 0.75 : 1}
        />
      );
    })}
  </svg>
);

/**
 * The career on one axis, a dot per month. Pick a role (or use the arrow keys)
 * to read its notes. Everything comes from experience.ts, so it grows on its own.
 */
const ReleaseHistory = () => {
  const [active, setActive] = useState(experiences[0].id);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const end = thisMonth();
  const total = end - START + 1;
  const years = useMemo(() => {
    const out: number[] = [];
    for (let y = Math.ceil(START / 12); y * 12 <= end; y++) out.push(y);
    return out;
  }, [end]);
  const current = experiences.find((e) => e.id === active)!;

  const onKey = (ev: KeyboardEvent) => {
    const i = experiences.findIndex((e) => e.id === active);
    const next = ev.key === "ArrowDown" ? i + 1 : ev.key === "ArrowUp" ? i - 1 : -1;
    if (next < 0 || next >= experiences.length) return;
    ev.preventDefault();
    setActive(experiences[next].id);
    tabs.current[next]?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label="Roles" aria-orientation="vertical" onKeyDown={onKey}>
        {experiences.map((e, i) => {
          const on = e.id === active;
          return (
            <button
              key={e.id}
              ref={(el) => (tabs.current[i] = el)}
              id={`role-${e.id}`}
              role="tab"
              type="button"
              aria-selected={on}
              aria-controls="role-panel"
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(e.id)}
              className={cn(
                "w-full grid md:grid-cols-[200px_1fr] gap-x-6 gap-y-2 items-center text-left px-3 -mx-3 py-3 md:py-2 rounded-xl transition-colors",
                on ? "text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
              )}
              style={{ width: "calc(100% + 1.5rem)" }}
            >
              <span className="flex md:block items-baseline justify-between gap-3">
                <span className={cn("text-[17px]", on ? "font-semibold" : "font-medium")}>{e.company}</span>
                <span className="md:hidden text-[14px]">{e.period}</span>
              </span>
              <MonthRow
                id={e.id}
                from={toMonths(e.start) - START}
                to={(e.end ? toMonths(e.end) : end) - START}
                total={total}
                on={on}
              />
            </button>
          );
        })}
        <div className="grid md:grid-cols-[200px_1fr] gap-x-6" aria-hidden="true">
          <span />
          <div className="relative h-6 mt-1 text-[13px] text-muted-foreground tabular-nums">
            {years.map((y) => (
              <span
                key={y}
                className={cn("absolute", y % 2 === 0 && "hidden sm:inline")}
                style={{ left: `${((y * 12 - START) / total) * 100}%` }}
              >
                {y}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div
        key={current.id}
        id="role-panel"
        role="tabpanel"
        aria-labelledby={`role-${current.id}`}
        className="mt-8 panel p-6 sm:p-9 grid md:grid-cols-[270px_1fr] gap-6 md:gap-12 animate-fade-in"
      >
        <div>
          <img src={current.logo} alt="" className="w-11 h-11 rounded-xl object-contain bg-white p-1 border border-border" />
          <h3 className="mt-4 text-[25px] font-semibold tracking-[-0.03em] leading-[1.1]">{current.title}</h3>
          <div className="mt-1 text-[17px] font-medium text-yousaf">{current.company}</div>
          <div className="mt-2 text-[15px] text-muted-foreground leading-relaxed">
            {current.period}
            <br />
            {current.location}
          </div>
        </div>
        <div>
          <p className="text-[18px] leading-relaxed font-medium">{current.summary}</p>
          <ul className="mt-5 space-y-3">
            {current.description.slice(0, 3).map((d) => (
              <li key={d} className="dot-li text-[16px] leading-relaxed text-foreground/80">
                {d}
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-1.5">
            {current.stack.map((s) => (
              <span key={s} className="tool">
                {s}
              </span>
            ))}
          </div>
          <Link to={`/experience#${current.id}`} className="btn-link mt-6">
            {current.end ? "Everything I did there" : "Everything I do there"} <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ReleaseHistory;
