import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionProps {
  id?: string;
  title?: ReactNode;
  intro?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}

const Section = ({ id, title, intro, aside, children, className }: SectionProps) => (
  <section id={id} className={cn("rule-t py-16 sm:py-24 scroll-mt-16", className)}>
    <div className="wrap">
      {title && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">
          <div>
            <h2 className="h-section">{title}</h2>
            {intro && <p className="lede mt-4">{intro}</p>}
          </div>
          {aside && <div className="shrink-0">{aside}</div>}
        </div>
      )}
      {children}
    </div>
  </section>
);

export default Section;
