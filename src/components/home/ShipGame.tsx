import { useEffect, useRef, useState } from "react";
import { Hammer, FlaskConical, ShieldCheck, Rocket, RotateCcw, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * "Ship the release": a small pipeline of dots. The build runs through four
 * stages; now and then it stops on a real problem from the job, and you fix it
 * before it can go to production.
 */
const STAGES = [
  { id: "build", label: "Build", icon: Hammer },
  { id: "test", label: "Test", icon: FlaskConical },
  { id: "scan", label: "Scan", icon: ShieldCheck },
  { id: "deploy", label: "Deploy", icon: Rocket },
] as const;

const HOLDS: { gate: number; problem: string; fix: string }[] = [
  { gate: 0, problem: "Base image tag isn't pinned", fix: "Pin the digest" },
  { gate: 1, problem: "Flaky integration test", fix: "Quarantine & rerun" },
  { gate: 2, problem: "Critical CVE in the base image", fix: "Patch & rebuild" },
  { gate: 2, problem: "Unpinned GitHub Action in the workflow", fix: "Pin to a commit SHA" },
  { gate: 3, problem: "Terraform drift on the cluster", fix: "Plan & apply" },
  { gate: 3, problem: "Canary pod OOMKilled", fix: "Raise the memory limit" },
];

type Phase = "ready" | "running" | "hold" | "live";
const STEP = 650;

const ShipGame = () => {
  const [phase, setPhase] = useState<Phase>("ready");
  const [gate, setGate] = useState(-1);
  const [hold, setHold] = useState<(typeof HOLDS)[number] | null>(null);
  const [shipped, setShipped] = useState(0);
  const [cleared, setCleared] = useState(0);
  const [lastFix, setLastFix] = useState<number | null>(null);
  const plan = useRef<(typeof HOLDS)[number] | null>(null);
  const holdAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(timer.current), []);

  const advance = (g: number) => {
    timer.current = setTimeout(() => {
      if (g >= STAGES.length) {
        setPhase("live");
        setShipped((n) => n + 1);
        return;
      }
      setGate(g);
      if (plan.current && plan.current.gate === g) {
        setHold(plan.current);
        plan.current = null;
        holdAt.current = performance.now();
        setPhase("hold");
        return;
      }
      advance(g + 1);
    }, STEP);
  };

  const ship = () => {
    clearTimeout(timer.current);
    // most releases hit one hold, like real life
    plan.current = Math.random() < 0.8 ? HOLDS[Math.floor(Math.random() * HOLDS.length)] : null;
    setHold(null);
    setLastFix(null);
    setGate(-1);
    setPhase("running");
    advance(0);
  };

  const fix = () => {
    setLastFix((performance.now() - holdAt.current) / 1000);
    setCleared((n) => n + 1);
    setHold(null);
    setPhase("running");
    advance(gate + 1);
  };

  const DOTS = 40;
  const pos = phase === "live" ? DOTS : gate < 0 ? 0 : Math.round(((gate + 0.5) / STAGES.length) * DOTS);

  const status =
    phase === "ready"
      ? "Release v2.4.1 is built and waiting. Ship it."
      : phase === "running"
        ? `Running${gate >= 0 ? ` ${STAGES[gate].label.toLowerCase()}` : ""}…`
        : phase === "hold"
          ? `Stopped at ${STAGES[gate].label.toLowerCase()}: ${hold?.problem}.`
          : `Live in production${lastFix ? `, fixed in ${lastFix.toFixed(1)}s on the way` : ", no rollback"}.`;

  return (
    <div className="panel p-6 sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-[22px] font-semibold tracking-[-0.02em]">Ship a release</h3>
        <span className="text-[14px] text-muted-foreground tabular-nums">
          {shipped} shipped, {cleared} fixed
        </span>
      </div>

      <svg viewBox="0 0 400 20" className="mt-7 block w-full h-auto overflow-visible" aria-hidden="true">
        {Array.from({ length: DOTS }, (_, i) => {
          const done = i < pos;
          const head = i === pos - 1 && (phase === "running" || phase === "hold");
          return (
            <circle
              key={i}
              cx={i * 10 + 5}
              cy="10"
              r={head ? 7 : done ? 4 : 2}
              fill={head && phase === "hold" ? "hsl(var(--bad))" : done ? (i < 14 ? "var(--d1)" : i < 28 ? "var(--d2)" : "var(--d3)") : "var(--d-off)"}
              style={{ transition: "r .35s, fill .35s", transitionDelay: `${(i % 10) * 25}ms` }}
            />
          );
        })}
      </svg>
      <ol className="mt-4 grid grid-cols-4 text-center">
        {STAGES.map((g, i) => {
          const Icon = g.icon;
          const done = phase === "live" || i < gate || (i === gate && phase === "running");
          const held = phase === "hold" && i === gate;
          return (
            <li
              key={g.id}
              className={cn(
                "flex flex-col sm:flex-row items-center justify-center gap-1.5 text-[14px] font-medium transition-colors",
                held ? "text-bad" : done ? "text-foreground" : "text-muted-foreground"
              )}
            >
              <Icon className="w-4 h-4" /> {g.label}
            </li>
          );
        })}
      </ol>

      <p className="mt-7 min-h-[52px] text-[17px] leading-snug font-medium" aria-live="polite">
        {status}
      </p>

      {phase === "hold" ? (
        <button type="button" onClick={fix} className="btn w-full sm:w-auto bg-destructive text-destructive-foreground">
          <Wrench className="w-4 h-4" /> {hold?.fix}
        </button>
      ) : (
        <button type="button" onClick={ship} disabled={phase === "running"} className="btn-ghost w-full sm:w-auto disabled:opacity-60">
          {phase === "live" ? (
            <>
              <RotateCcw className="w-4 h-4" /> Ship another
            </>
          ) : (
            <>
              <Rocket className="w-4 h-4" /> Ship it
            </>
          )}
        </button>
      )}
    </div>
  );
};

export default ShipGame;
