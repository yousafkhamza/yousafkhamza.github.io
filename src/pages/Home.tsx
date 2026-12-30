import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Copy } from "lucide-react";
import ShapeStory from "@/components/home/ShapeStory";
import ReachMe from "@/components/home/ReachMe";
import ShipGame from "@/components/home/ShipGame";
import ReleaseHistory from "@/components/home/ReleaseHistory";
import StatusBoard from "@/components/home/StatusBoard";
import StackView from "@/components/home/StackView";
import WhyStrip from "@/components/home/WhyStrip";
import AiSection from "@/components/home/AiSection";
import Section from "@/components/layout/Section";
import ProjectCard from "@/components/ProjectCard";
import Reveal from "@/components/Reveal";
import { projects } from "@/data/projects";
import { OPEN_TO_WORK } from "@/data/availability";
import { profile, services } from "@/data/profile";
import Price from "@/components/Price";
import { CertPasses, QualificationPasses } from "@/components/Credentials";

const CopyEmail = () => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(profile.email);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          window.location.href = `mailto:${profile.email}`;
        }
      }}
      className="btn-ghost px-5"
    >
      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      {copied ? "copied" : profile.email}
    </button>
  );
};

const Home = () => {

  // the AI projects have their own section above, so lead with the rest here
  const featured = projects.filter((p) => !p.categories.includes("AI")).slice(0, 3);

  return (
    <div>
      <ShapeStory />
      <ReachMe />

      <Section
        id="ai"
        title="AI that takes the first look, before you do"
        intro="What I run at work, and three open-source tools you can try live."
      >
        <AiSection />
      </Section>

      <Section
        id="work"
        title="More open-source tools"
        intro="Each one started as a problem at work. All open source and documented, and most run in a browser with nothing to install."
        aside={
          <Link to="/projects" className="btn-link">
            All {projects.length} projects <ArrowRight className="w-4 h-4" />
          </Link>
        }
      >
        <div className="grid md:grid-cols-3 gap-5">
          {featured.map((p) => (
            <Reveal key={p.id}>
              <ProjectCard project={p} compact />
            </Reveal>
          ))}
        </div>
      </Section>

      <Section
        id="career"
        title="Six roles, one dot a month"
        intro="From TechOps in 2018 to senior DevOps in Dubai. Pick a role to see what I did there."
      >
        <Reveal>
          <ReleaseHistory />
        </Reveal>
      </Section>

      <WhyStrip />

      <Section
        id="impact"
        title="Platform status"
        intro="Every area I work in, the year it started and what it delivered. Open a row to see where each result came from."
      >
        <Reveal>
          <StatusBoard />
        </Reveal>
      </Section>

      <Section
        id="services"
        title="I also help people get into DevOps"
        intro="Career guidance, resume reviews, mock interviews and infrastructure reviews. Ask through the contact form."
        aside={
          <Link to="/services" className="btn-link">
            How it works <ArrowRight className="w-4 h-4" />
          </Link>
        }
      >
        <ul className="grid md:grid-cols-2 gap-x-14">
          {services.map((s) => (
            <li key={s.id} className="dots-t py-7 flex flex-col">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h3 className="text-[23px] font-semibold tracking-[-0.025em]">{s.title}</h3>
                <Price usd={s.priceUsd} unit={s.unit} />
              </div>
              <p className="mt-2 mb-3 text-[16px] leading-relaxed text-muted-foreground">{s.who}</p>
              <Link to={`/contact?topic=${s.id}`} className="btn-link mt-auto self-start">
                Ask about this <ArrowRight className="w-4 h-4" />
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="stack" title="What I work with" intro="The ones with a dot are my main tools. The rest I have also shipped with.">
        <StackView />
      </Section>

      <Section id="credentials" title="Certified and qualified">
        <CertPasses />
        <div className="mt-8">
          <QualificationPasses />
        </div>
      </Section>

      <section className="rule-t" aria-labelledby="talk-title">
        <div className="wrap py-20 sm:py-28 grid lg:grid-cols-[1.25fr_1fr] gap-12 lg:gap-16 items-center">
          <div>
            <h2 id="talk-title" className="h-page">
              {OPEN_TO_WORK ? "Looking for someone to own your platform?" : "Want to talk platforms?"}
            </h2>
            <p className="lede mt-6">
              {OPEN_TO_WORK
                ? "Open to senior DevOps, platform engineering and SRE roles. The fastest way to reach me is email or LinkedIn."
                : "Recruiters, teams and people starting out are all welcome. Email or LinkedIn is the fastest way to reach me."}
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/contact?topic=hiring" className="btn-primary">
                Start a conversation <ArrowRight className="w-4 h-4" />
              </Link>
              <CopyEmail />
              <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                LinkedIn
              </a>
            </div>
          </div>
          <ShipGame />
        </div>
      </section>
    </div>
  );
};

export default Home;
