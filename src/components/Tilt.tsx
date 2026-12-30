import { PointerEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Tips a card towards the mouse, with a soft light that follows it. Mouse only, and
 * the CSS leaves it flat for "reduce motion". The pointer position goes straight to
 * CSS variables, so moving the mouse never re-renders the card.
 */
const Tilt = ({ children, className }: { children: ReactNode; className?: string }) => {
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const b = el.getBoundingClientRect();
    el.style.setProperty("--tx", String((e.clientX - b.left) / b.width - 0.5));
    el.style.setProperty("--ty", String((e.clientY - b.top) / b.height - 0.5));
    el.classList.add("on");
  };
  const leave = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.classList.remove("on");
  };
  return (
    <div className={cn("tilt h-full", className)} onPointerMove={move} onPointerLeave={leave}>
      <div className="tilt-in h-full">{children}</div>
    </div>
  );
};

export default Tilt;
