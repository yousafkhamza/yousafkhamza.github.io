import { ReactNode, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, FileDown } from "lucide-react";
import DotCloud from "@/components/dots/DotCloud";
import { ShapeId } from "@/components/dots/shapes";
import { profile, yearsOfExperience } from "@/data/profile";
import { cn } from "@/lib/utils";

/** the opening: one cloud of dots, five shapes, one line of the story each */
interface Chapter {
  shape: ShapeId;
  name: string;
  title: string;
  body: ReactNode;
  actions: ReactNode;
}

const CHAPTERS: Chapter[] = [
  {
    shape: "rack",
    name: "Start",
    title: "I keep production boring.",
    body: (
      <>
        I'm {profile.name}, a Senior DevOps &amp; Platform Engineer in Dubai. {yearsOfExperience()}+ years running AWS and
        Kubernetes platforms for fintech and regulated enterprises.
      </>
    ),
    actions: (
      <>
        <Link to="/contact?topic=hiring" className="btn-primary">
          Get in touch <ArrowRight className="w-4 h-4" />
        </Link>
        <a href={profile.resume} target="_blank" rel="noopener" className="btn-ghost">
          <FileDown className="w-4 h-4" /> Resume PDF
        </a>
      </>
    ),
  },
  {
    shape: "helm",
    name: "Kubernetes",
    title: "30+ apps moved to Kubernetes.",
    body: "From ECS to EKS with Helm and Argo CD, at 99.9% availability and with 60% less deployment effort.",
    actions: (
      <Link to="/experience#pay10" className="btn-primary">
        Read how <ArrowRight className="w-4 h-4" />
      </Link>
    ),
  },
  {
    shape: "core",
    name: "AI",
    title: "AI that looks but never touches.",
    body: "I build agents that investigate broken pods and failed pipelines with read-only access, then hand over the fix.",
    actions: (
      <Link to="/projects?filter=ai" className="btn-primary">
        See the AI work <ArrowRight className="w-4 h-4" />
      </Link>
    ),
  },
  {
    shape: "tower",
    name: "Now",
    title: "Now at Bamboo Card, Dubai.",
    body: "Self-hosted CI on spot EC2, a streaming data platform, and AI agents in daily operations.",
    actions: (
      <Link to="/experience#bamboo" className="btn-primary">
        What I do there <ArrowRight className="w-4 h-4" />
      </Link>
    ),
  },
  {
    shape: "at",
    name: "Contact",
    title: "Hiring, or need a hand?",
    body: "Recruiters, startups and people getting into DevOps all reach me the same way. I reply by email.",
    actions: (
      <>
        <Link to="/contact" className="btn-primary">
          Contact me <ArrowRight className="w-4 h-4" />
        </Link>
        <Link to="/services" className="btn-ghost">
          Services
        </Link>
      </>
    ),
  },
];

const LAST = CHAPTERS.length - 1;
const SHAPES = CHAPTERS.map((c) => c.shape);

const ShapeStory = () => {
  const box = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [at, setAt] = useState(0);

  useEffect(() => {
    const read = () => {
      const el = box.current;
      if (!el) return;
      const room = el.offsetHeight - window.innerHeight;
      const p = room > 0 ? Math.max(0, Math.min(LAST, (-el.getBoundingClientRect().top / room) * LAST)) : 0;
      progress.current = p;
      setAt(Math.round(p));
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);

  const goTo = (i: number) => {
    const el = box.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (i / LAST) * (el.offsetHeight - window.innerHeight) });
  };

  return (
    <section ref={box} aria-label="Introduction" className="relative -mt-16 h-[420vh]">
      <div className="sticky top-0 h-[100svh] min-h-[540px] overflow-hidden">
        <DotCloud
          shapes={SHAPES}
          progress={progress}
          centre={{ wide: [0.7, 0.53], narrow: [0.5, 0.31] }}
          scale={{ wide: [0.31, 0.235], narrow: [0.175, 0.32] }}
          className="absolute inset-0"
        />
        <div className="wrap relative h-full pointer-events-none">
          {CHAPTERS.map((c, i) => {
            const Title = i === 0 ? "h1" : "h2";
            return (
              <div
                key={c.shape}
                className={cn(
                  "absolute left-5 right-12 sm:left-8 bottom-[7svh] md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:right-auto md:w-[min(520px,46%)] transition-[opacity,visibility] duration-500",
                  i === at ? "opacity-100 visible pointer-events-auto" : "opacity-0 invisible"
                )}
              >
                <Title className="text-[clamp(38px,5.6vw,76px)] font-semibold leading-[0.98] tracking-[-0.045em]">{c.title}</Title>
                <p className="mt-4 sm:mt-6 text-[17px] sm:text-[19px] leading-relaxed text-muted-foreground max-w-[46ch]">{c.body}</p>
                <div className="mt-6 sm:mt-8 flex flex-wrap gap-3">{c.actions}</div>
              </div>
            );
          })}
        </div>
        <nav aria-label="Chapters" className="absolute right-1 sm:right-5 top-1/2 -translate-y-1/2 flex flex-col">
          {CHAPTERS.map((c, i) => (
            <button
              key={c.shape}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Chapter ${i + 1}: ${c.name}`}
              aria-current={i === at ? "step" : undefined}
              className="w-10 h-10 grid place-items-center group"
            >
              <span
                className={cn(
                  "rounded-full transition-all duration-300",
                  i === at ? "w-4 h-4 bg-primary" : "w-2 h-2 bg-muted-foreground/60 group-hover:bg-foreground"
                )}
              />
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
};

export default ShapeStory;
