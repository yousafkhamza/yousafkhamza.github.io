import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import PageHero from "@/components/layout/PageHero";
import Section from "@/components/layout/Section";
import { services, yearsOfExperience } from "@/data/profile";
import Price from "@/components/Price";
import { useAedRate } from "@/hooks/useAedRate";
import { useVisitor } from "@/hooks/useVisitor";

const steps = [
  ["Send a request", "Use the contact form and pick the service. Add a line about where you are and what you want out of it."],
  ["We agree the details", "I reply by email to agree a time, what to prepare, and anything else we need to settle first."],
  ["The session", "A video call (Google Meet or Zoom), or an async written review for resumes."],
  ["Follow-up notes", "You get the key points in writing so you are not relying on memory."],
];

const ServicesPage = () => {
  const { live, rates } = useAedRate();
  const cur = useVisitor().currency;
  // what Price actually shows: a non-AED currency falls back to USD until its live rate arrives
  const shownIn = cur === "USD" || cur === "AED" || rates?.[cur] ? cur : "USD";

  return (
    <div>
      <PageHero
        shape="chat"
        title="Office hours."
        description={`${yearsOfExperience()}+ years in DevOps, from TechOps support to leading production platforms. If you are trying to get into the field, move up a level, or get a second pair of eyes on your infrastructure, I can help.`}
      >
        <div className="mt-8">
          <Link to="/contact?topic=career" className="btn-primary">
            Request a session <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </PageHero>

      <section className="wrap pb-12">
        {services.map((s) => (
          <article key={s.id} id={s.id} className="dots-t scroll-mt-16 py-10 sm:py-12 grid lg:grid-cols-[1.1fr_1.2fr_220px] gap-x-12 gap-y-6">
            <div>
              <h2 className="text-[29px] font-semibold tracking-[-0.035em] leading-[1.08]">{s.title}</h2>
              <p className="mt-3 text-[16.5px] text-muted-foreground leading-relaxed">{s.who}</p>
            </div>
            <ul className="space-y-2.5">
              {s.what.map((w) => (
                <li key={w} className="dot-li text-[16.5px] leading-relaxed">
                  {w}
                </li>
              ))}
            </ul>
            <div className="flex flex-row lg:flex-col flex-wrap items-end lg:items-start justify-between lg:justify-start gap-4">
              <div>
                <Price usd={s.priceUsd} unit={s.unit} />
                <div className="mt-1.5 text-[15px] text-muted-foreground">{s.format}</div>
              </div>
              <Link to={`/contact?topic=${s.id}`} className="btn-primary">
                Ask about this <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </article>
        ))}
      </section>

      <div className="wrap mb-12 text-[15px] text-muted-foreground">
        {shownIn === "USD"
          ? "Prices in US dollars."
          : `Prices are set in US dollars and shown in ${shownIn} ${shownIn === "AED" && !live ? "at the fixed peg (3.6725)" : "at today's rate"}.`}{" "}
        I'm based in Dubai, UAE, and sessions run on Dubai time (GMT+4). Payment details are shared by email when we confirm the session.
      </div>

      <Section title="How it works">
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
          {steps.map(([t, d], i) => (
            <li key={t}>
              {/* step 1 is one dot, step 4 is four */}
              <div className="flex gap-2" aria-hidden="true">
                {steps.map((_, k) => (
                  <span key={k} className="w-3.5 h-3.5 rounded-full" style={{ background: k <= i ? `color-mix(in oklab, var(--d1), var(--d3) ${k * 33}%)` : "var(--d-off)" }} />
                ))}
              </div>
              <h3 className="mt-5 text-[21px] font-semibold tracking-[-0.02em]">{t}</h3>
              <p className="mt-2 text-[16px] text-muted-foreground leading-relaxed">{d}</p>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  );
};

export default ServicesPage;
