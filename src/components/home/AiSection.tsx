import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Bot, BookOpenText, Github, ShieldAlert } from "lucide-react";
import { projects } from "@/data/projects";
import Reveal from "@/components/Reveal";
import Tilt from "@/components/Tilt";
import ProjectImage from "@/components/ProjectImage";

/** The AI projects, each with a live demo. Shown three to a row on wide screens; add new ones here. */
const META: Record<string, { icon: typeof Bot; headline: string; body: string }> = {
  pipelineguard: {
    icon: ShieldAlert,
    headline: "Catches CI attacks before they land",
    body: "Scans GitHub Actions workflows against 36 attack patterns, points at the exact line and grades the pipeline. Claude or OpenAI drafts the fixed YAML. Runs in the browser, as a CLI, or as an Action with SARIF.",
  },
  "k8s-incident-copilot": {
    icon: Bot,
    headline: "An agent that debugs Kubernetes",
    body: "Watches your namespaces, investigates a broken pod with read-only cluster tools, and posts the root cause and the fix to Slack or Teams. Runs Qwen 2.5 on Ollama inside the cluster, or Claude, OpenAI, Gemini and Bedrock.",
  },
  "platform-copilot": {
    icon: BookOpenText,
    headline: "Answers from your own docs",
    body: "Ask questions about your own runbooks and get answers cited back to the source file. Qdrant for retrieval, Ollama for inference, FastAPI in between, and nothing leaves the cluster.",
  },
};

const AiSection = () => {
  const items = projects.filter((p) => META[p.id]);
  return (
    <div>
      <p className="panel p-6 sm:p-8 mb-5 text-[18px] sm:text-[20px] leading-relaxed max-w-none">
        <span className="font-semibold">At work:</span>{" "}
        <span className="text-muted-foreground">
          I run a read-only Claude Code agent that investigates failed pipelines, infrastructure changes and IAM questions, then hands
          over the fix as commands. A guard blocks every write, so it can never change anything itself.
        </span>
      </p>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((p) => {
          const m = META[p.id];
          const Icon = m.icon;
          return (
            <Reveal key={p.id}>
              <Tilt>
                <article className="panel h-full overflow-hidden flex flex-col group">
                  <a href={p.demo ?? p.github} target="_blank" rel="noopener noreferrer" className="block aspect-video overflow-hidden border-b border-border" tabIndex={-1}>
                    <ProjectImage project={p} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  </a>
                  <div className="p-6 flex flex-col flex-1">
                    <div className="flex items-center gap-2.5 text-[15px] text-muted-foreground">
                      <Icon className="w-4 h-4 text-yousaf" /> {p.title}
                    </div>
                    <h3 className="mt-3 text-[24px] font-semibold tracking-[-0.03em] leading-[1.1]">{m.headline}</h3>
                    <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{m.body}</p>
                    <div className="mt-auto pt-5 flex items-center gap-2">
                      {p.demo && (
                        <a href={p.demo} target="_blank" rel="noopener noreferrer" className="btn-primary h-10 px-4 text-[15px]">
                          See it live <ArrowUpRight className="w-4 h-4" />
                        </a>
                      )}
                      {p.github && (
                        <a href={p.github} target="_blank" rel="noopener noreferrer" className="btn-ghost h-10 px-4 text-[15px]">
                          <Github className="w-4 h-4" /> Code
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              </Tilt>
            </Reveal>
          );
        })}
      </div>
      <Link to="/projects?filter=ai" className="btn-link mt-6">
        AI projects on the projects page <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
};

export default AiSection;
