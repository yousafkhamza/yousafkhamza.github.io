import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { FileDown } from "lucide-react";
import PageHero from "@/components/layout/PageHero";
import Section from "@/components/layout/Section";
import { experiences } from "@/data/experience";
import { profile, yearsOfExperience } from "@/data/profile";
import { CertPasses, QualificationPasses } from "@/components/Credentials";

const ExperiencePage = () => {
  const { hash } = useLocation();


  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }, [hash]);

  return (
    <div>
      <PageHero
        shape="tower"
        title={<>{yearsOfExperience()} years, {experiences.length} teams.</>}
        description="From TechOps support in 2018 to senior DevOps on fintech and gift card platforms in Dubai. Every role is below, newest first."
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={profile.resume} target="_blank" rel="noopener" className="btn-primary">
            <FileDown className="w-4 h-4" /> Resume PDF
          </a>
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="btn-ghost">
            LinkedIn profile
          </a>
        </div>
      </PageHero>

      <section className="wrap pt-6 pb-12 sm:pb-16">
        {experiences.map((e, i) => (
          <article
            key={e.id}
            id={e.id}
            className="scroll-mt-20 grid grid-cols-[20px_minmax(0,1fr)] md:grid-cols-[24px_250px_minmax(0,1fr)] gap-x-5 md:gap-x-8"
            style={{ ["--dc" as string]: `color-mix(in oklab, var(--d3), var(--d1) ${Math.round((i / (experiences.length - 1)) * 100)}%)` }}
          >
            {/* the line: a big dot per role, small dots between them */}
            <div className="rail row-span-2 md:row-span-1" aria-hidden="true">
              <span />
            </div>
            <header className="pb-5 md:pb-20">
              <h2 className="text-[27px] font-semibold tracking-[-0.03em] leading-[1.08]">{e.company}</h2>
              <div className="mt-1.5 text-[17px] font-medium">{e.title}</div>
              <div className="mt-2 text-[15px] text-muted-foreground leading-relaxed">
                {e.period}
                <br />
                {e.location}
              </div>
              <img src={e.logo} alt="" className="mt-4 w-11 h-11 rounded-xl object-contain bg-white p-1 border border-border hidden md:block" />
            </header>
            <div className="col-start-2 md:col-start-3 pb-16 md:pb-20">
              <p className="text-[19px] sm:text-[21px] leading-snug font-medium tracking-[-0.01em]">{e.summary}</p>
              <ul className="mt-6 space-y-3.5">
                {e.description.map((d) => (
                  <li key={d} className="dot-li text-[16.5px] leading-relaxed text-foreground/80 max-w-[72ch]">
                    {d}
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-wrap gap-1.5">
                {e.stack.map((s) => (
                  <span key={s} className="tool">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </article>
        ))}
      </section>

      <Section title="Certifications">
        <CertPasses />
      </Section>

      <Section title="Where it started">
        <QualificationPasses />
      </Section>
    </div>
  );
};

export default ExperiencePage;
