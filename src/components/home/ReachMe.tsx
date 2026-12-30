import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, Copy, FileDown } from "lucide-react";
import { profile, yearsOfExperience } from "@/data/profile";
import { experiences } from "@/data/experience";
import { certifications } from "@/data/certifications";
import { OPEN_TO_WORK } from "@/data/availability";
import { useClock } from "@/hooks/useClock";
import { useOfficeStatus } from "@/hooks/useOfficeStatus";
import { cn } from "@/lib/utils";

/** Different people come here for different things: the shortest path for each, next to the facts HR needs. */
type Go = { label: string; to: string; external?: boolean };

const PATHS: { who: string; title: string; body: string; go: [Go, Go] }[] = [
  {
    who: "Recruiters & HR",
    title: "Hiring for a DevOps role",
    body: "The resume, every role with dates and results, and a direct line to me.",
    go: [
      { label: "Message me", to: "/contact?topic=hiring" },
      { label: "Experience", to: "/experience" },
    ],
  },
  {
    who: "Startups & teams",
    title: "Help with your cloud",
    body: "An infrastructure review for teams on AWS or Kubernetes: cost, security and reliability fixes you can act on.",
    go: [
      { label: "Ask for a review", to: "/contact?topic=infra" },
      { label: "Services", to: "/services" },
    ],
  },
  {
    who: "New to DevOps",
    title: "Learning the job",
    body: "1:1 guidance, resume reviews and mock interviews, and four games to practise on.",
    go: [
      { label: "Office hours", to: "/services" },
      { label: "Play", to: "/play" },
    ],
  },
  {
    who: "Engineers",
    title: "Want to see the work",
    body: "Open-source tools with live demos and code, and the stack I run.",
    go: [
      { label: "Projects", to: "/projects" },
      { label: "GitHub", to: profile.github, external: true },
    ],
  },
];

const GoLink = ({ g }: { g: Go }) =>
  g.external ? (
    <a href={g.to} target="_blank" rel="noopener noreferrer" className="btn-link">
      {g.label} <ArrowUpRight className="w-4 h-4" />
    </a>
  ) : (
    <Link to={g.to} className="btn-link">
      {g.label} <ArrowRight className="w-4 h-4" />
    </Link>
  );

const coreCerts = certifications.filter((c) => c.core && c.id !== "genai").map((c) => c.short);

/** everything needed to decide "call or not" */
const QuickRead = () => {
  const [copied, setCopied] = useState(false);
  const time = useClock(profile.timezone);
  const office = useOfficeStatus(profile.timezone);

  const rows: [string, string][] = [
    ["Role", profile.role],
    ["Experience", `${yearsOfExperience()}+ years, since Oct 2018`],
    ["Current", `${experiences[0].title}, ${experiences[0].company}`],
    ["Based in", `${profile.location} · ${profile.residency}`],
    ["Certified", coreCerts.join(" · ")],
    ["Domain", profile.domains.join(" · ")],
    [OPEN_TO_WORK ? "Open to" : "Works as", profile.openTo.join(" · ")],
  ];

  const copy = async () => {
    const text = [
      profile.name,
      ...rows.map(([k, v]) => `${k}: ${v}`),
      `Email: ${profile.email}`,
      `Phone: ${profile.phone}`,
      `LinkedIn: ${profile.linkedin}`,
      `Portfolio: ${profile.site}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };

  return (
    <aside className="panel p-6 sm:p-7 self-start lg:sticky lg:top-24" aria-label="Profile summary">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h3 className="text-[22px] font-semibold tracking-[-0.02em]">{profile.name}</h3>
        <span className="flex items-center gap-2 text-[14px] text-muted-foreground tabular-nums">
          <span className={cn("w-2 h-2 rounded-full", office.online ? "bg-ok blink" : "bg-muted-foreground/60")} />
          {office.online ? "At my desk" : "Away"}, {time} in Dubai
        </span>
      </div>
      <dl className="mt-5 grid grid-cols-[92px_1fr] gap-x-4 gap-y-3 text-[15px]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="label pt-px">{k}</dt>
            <dd className="leading-snug font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
        <a href={profile.resume} target="_blank" rel="noopener" className="btn-primary px-4">
          <FileDown className="w-4 h-4" /> Resume PDF
        </a>
        <button type="button" onClick={copy} className="btn-ghost px-4">
          {copied ? <Check className="w-4 h-4 text-ok" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied" : "Copy summary"}
        </button>
      </div>
    </aside>
  );
};

const ReachMe = () => (
  <section id="reach" className="relative scroll-mt-16" aria-labelledby="reach-title">
    <div className="wrap py-16 sm:py-24 grid lg:grid-cols-[minmax(0,1fr)_420px] gap-10 lg:gap-16">
      <div>
        <h2 id="reach-title" className="h-section">What brings you here?</h2>
        <ul className="mt-8">
          {PATHS.map((p) => (
            <li key={p.who} className="dots-t py-7 grid sm:grid-cols-[150px_1fr] gap-x-8 gap-y-2">
              <span className="label sm:pt-1.5">{p.who}</span>
              <div>
                <h3 className="text-[23px] font-semibold tracking-[-0.025em] leading-tight">{p.title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground max-w-[56ch]">{p.body}</p>
                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
                  <GoLink g={p.go[0]} />
                  <GoLink g={p.go[1]} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <QuickRead />
    </div>
  </section>
);

export default ReachMe;
