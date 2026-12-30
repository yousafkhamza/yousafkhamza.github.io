import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { experiences } from "@/data/experience";
import { projects } from "@/data/projects";
import { statusComponents } from "@/data/status";
import { OPEN_TO_WORK } from "@/data/availability";
import { yearsOfExperience } from "@/data/profile";
import { cn } from "@/lib/utils";

/**
 * Impact as a status page: every area I work in is a "component" with a run of dots per
 * year since my first role. Lit from the year it first shows up in a role. Hover
 * (or tap) the dots for where I was that year; open a row for the results behind it.
 * Years and companies come from experience.ts, so the rows grow on their own.
 */
const yearOf = (iso: string) => Number(iso.slice(0, 4));

/** dots per year, and the screen width each one is for */
const DENSITY: [number, string][] = [
  [4, "sm:hidden"],
  [6, "hidden sm:block lg:hidden"],
  [12, "hidden lg:block"],
];

/** One row of real circles, evenly spaced over the full width, so no dot is cut or squashed. */
const DotRow = ({
  years,
  perYear,
  from,
  className,
  label,
  onYear,
}: {
  years: number[];
  perYear: number;
  from: number;
  className: string;
  label: (year: number) => string;
  onYear: (label: string) => void;
}) => {
  const total = years.length * perYear;
  return (
    <svg className={cn("w-full h-4", className)}>
      {Array.from({ length: total }, (_, i) => {
        const on = years[Math.floor(i / perYear)] >= from;
        return (
          <circle
            key={i}
            cx={`${((i + 0.5) / total) * 100}%`}
            cy="8"
            r={on ? 3.2 : 1.3}
            className={on ? "pop" : undefined}
            style={{ animationDelay: `${Math.round((i / total) * 900)}ms`, fill: on ? `color-mix(in oklab, var(--d1), var(--d3) ${Math.round((i / (total - 1)) * 100)}%)` : "var(--d-off)" }}
          />
        );
      })}
      {years.map((y, i) => (
        <rect
          key={y}
          x={`${(i / years.length) * 100}%`}
          width={`${100 / years.length}%`}
          height="16"
          fill="transparent"
          onMouseEnter={() => onYear(label(y))}
        >
          <title>{label(y)}</title>
        </rect>
      ))}
    </svg>
  );
};

const StatusBoard = () => {
  const now = new Date().getFullYear();
  const first = Math.min(...experiences.map((e) => yearOf(e.start)));
  const years = useMemo(() => Array.from({ length: now - first + 1 }, (_, i) => first + i), [first, now]);

  // where I was in a given year, oldest first: "Alamy → Pay10 UAE"
  const whereIn = (y: number) =>
    [...experiences]
      .reverse()
      .filter((e) => yearOf(e.start) <= y && (e.end ? yearOf(e.end) : now) >= y)
      .map((e) => e.company)
      .join(" → ");

  const [open, setOpen] = useState<string | null>("kubernetes");
  const [tip, setTip] = useState<string>("");

  const count = (c: string) => projects.filter((p) => p.categories.includes(c as never)).length;
  const oss = [
    { v: projects.length, l: "open-source projects", to: "/projects" },
    { v: projects.filter((p) => p.demo).length, l: "with a live demo", to: "/projects" },
    { v: count("AI"), l: "AI / LLM tools", to: "/projects?filter=ai" },
    { v: count("Kubernetes"), l: "Kubernetes tools", to: "/projects?filter=kubernetes" },
    { v: count("Security"), l: "security tools", to: "/projects?filter=security" },
    { v: count("AWS"), l: "AWS tools", to: "/projects?filter=aws" },
  ];

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-start gap-4 px-5 sm:px-6 py-5" data-testid="status-banner">
        <span className="mt-2 w-3 h-3 shrink-0 rounded-full bg-ok blink" aria-hidden />
        <div className="min-w-0">
          <div className="text-[22px] sm:text-[25px] font-semibold tracking-[-0.03em] leading-tight">All systems operational</div>
          <div className="mt-1 text-[16px] text-muted-foreground">
            {yearsOfExperience()}+ years in production, {experiences.length} roles.
            {OPEN_TO_WORK && " Open to Senior DevOps, Platform and SRE roles."}
          </div>
        </div>
      </div>

      <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-border dots-t">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[18px] font-semibold">Components</h3>
          <span className="text-[14px] text-muted-foreground">Hover a row for the year, open a row for where each result came from.</span>
        </div>
        {/* the year scale, once, lined up with the dots */}
        <div className="mt-2.5 flex text-[12.5px] sm:text-[13px] font-medium text-muted-foreground tabular-nums" aria-hidden>
          {years.map((y) => (
            <span key={y} className={cn("flex-1 text-center", y === now && "text-yousaf")}>
              {y === now ? (
                "Now"
              ) : (
                <>
                  <span className="hidden sm:inline">{y}</span>
                  <span className="sm:hidden">'{String(y).slice(2)}</span>
                </>
              )}
            </span>
          ))}
        </div>
      </div>

      <div onMouseLeave={() => setTip("")}>
        {statusComponents.map((c) => {
          const isOpen = open === c.id;
          const active = years.filter((y) => y >= c.from).length;
          return (
            <div key={c.id} className="border-b border-border" data-testid="status-row">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : c.id)}
                aria-expanded={isOpen}
                aria-label={`${c.name}: in use ${c.from} to today, ${active} of ${years.length} years`}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 items-center w-full px-5 sm:px-6 py-3 text-left hover:bg-secondary/50 transition-colors"
              >
                <span className="flex items-center gap-2 font-semibold text-[16px]">
                  <ChevronRight className={cn("w-4 h-4 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-90")} />
                  {c.name}
                </span>
                <span className="text-[14px] font-medium text-muted-foreground whitespace-nowrap tabular-nums">
                  since {c.from}
                </span>
                {/* the results, always visible: a recruiter should not have to click for the numbers */}
                <span className="col-span-2 -mt-1 pl-6 text-[14.5px] leading-snug text-muted-foreground" data-testid="status-summary">
                  {c.evidence.map((e, i) => (
                    <span key={e.label}>
                      {i > 0 && <span className="mx-1.5 opacity-50">·</span>}
                      <span className="font-semibold text-foreground">{e.value}</span> {e.short}
                    </span>
                  ))}
                </span>
                <span className="col-span-2 block h-4" aria-hidden>
                  {DENSITY.map(([perYear, show]) => (
                    <DotRow
                      key={perYear}
                      years={years}
                      perYear={perYear}
                      className={show}
                      from={c.from}
                      label={(y) => `${c.name} · ${y} · ${y >= c.from ? `in use at ${whereIn(y)}` : "not yet"}`}
                      onYear={setTip}
                    />
                  ))}
                </span>
              </button>
              {isOpen && (
                <div className="px-5 sm:px-6 pb-5 pl-11 sm:pl-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-fade-in">
                  {c.evidence.map((e) => (
                    <div key={e.label} className="rounded-xl border border-border bg-secondary/60 px-4 py-3">
                      <div className="text-[25px] font-semibold tracking-[-0.03em] leading-none">{e.value}</div>
                      <div className="mt-1.5 text-[14.5px] leading-snug text-muted-foreground">{e.label}</div>
                      {e.where && <div className="mt-1.5 text-[13px] font-semibold text-yousaf">{e.where}</div>}
                    </div>
                  ))}
                  {c.id === "ai" && (
                    <Link to="/projects?filter=ai" className="rounded-xl border border-border bg-secondary/60 px-4 py-3 hover:border-foreground/40 transition-colors">
                      <div className="text-[25px] font-semibold tracking-[-0.03em] leading-none">{count("AI")}</div>
                      <div className="mt-1.5 text-[14.5px] leading-snug text-muted-foreground">open-source AI tools with live demos</div>
                      <div className="mt-1.5 text-[13px] font-semibold text-yousaf inline-flex items-center gap-1">
                        See them <ArrowUpRight className="w-3.5 h-3.5" />
                      </div>
                    </Link>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="px-5 sm:px-6 py-2.5 min-h-[40px] text-[14px] text-muted-foreground" aria-live="polite" data-testid="status-tip">
        {tip || "Lit from the year an area first shows up in my roles."}
      </div>

      {/* open-source, counted from the project list */}
      <div className="border-t border-border bg-secondary/50 px-5 sm:px-6 py-4">
        <div className="label mb-2.5">Open source · github.com/yousafkhamza</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {oss.map((o) => (
            <Link key={o.l} to={o.to} className="rounded-xl border border-border bg-card px-3.5 py-2.5 hover:border-foreground/40 transition-colors">
              <div className="text-[25px] font-semibold tracking-[-0.03em] leading-none">{o.v}</div>
              <div className="mt-1 text-[13.5px] text-muted-foreground leading-snug">{o.l}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StatusBoard;
