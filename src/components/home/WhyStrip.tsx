import Reveal from "@/components/Reveal";

/** four proof points a hiring manager can scan in five seconds */
const ITEMS = [
  { n: "30+", title: "Migrations without drama", body: "30+ apps moved from ECS to EKS with Helm and Argo CD, deployment effort down 60%." },
  { n: "−90%", title: "Security that ships with the code", body: "Critical findings cut by 90%, with PCI DSS, SOC 2 and ISO 27001 checks running in the pipeline." },
  { n: "−25%", title: "Bills that go down", body: "A quarter off the monthly AWS bill with rightsizing and Karpenter, with no hit to SLAs." },
  { n: "3", title: "AI on the first look", body: "Three open-source AI tools: an agent for broken pods, answers from your own docs, and a scanner for CI attacks." },
];

const WhyStrip = () => (
  <section className="rule-t" aria-labelledby="why-title">
    <div className="wrap py-16 sm:py-20">
      <h2 id="why-title" className="h-section">Why teams bring me in</h2>
      <dl className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
        {ITEMS.map(({ n, title, body }, i) => (
          <Reveal key={title}>
            <dt>
              <span
                className="block text-[52px] font-semibold tracking-[-0.05em] leading-none tabular-nums"
                style={{ color: ["var(--d1)", "var(--d2)", "var(--d2)", "var(--d3)"][i] }}
              >
                {n}
              </span>
              <span className="block mt-4 text-[19px] font-semibold tracking-[-0.02em] leading-snug">{title}</span>
            </dt>
            <dd className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{body}</dd>
          </Reveal>
        ))}
      </dl>
    </div>
  </section>
);

export default WhyStrip;
