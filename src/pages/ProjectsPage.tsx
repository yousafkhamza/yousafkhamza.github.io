import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import PageHero from "@/components/layout/PageHero";
import ProjectCard from "@/components/ProjectCard";
import { projects, projectCategories, ProjectCategory } from "@/data/projects";
import { cn } from "@/lib/utils";

type Filter = "All" | ProjectCategory;

const ProjectsPage = () => {
  const [params, setParams] = useSearchParams();
  const fromUrl = projectCategories.find((c) => c.toLowerCase() === params.get("filter"));
  const [filter, setFilterState] = useState<Filter>(fromUrl ?? "All");
  const setFilter = (f: Filter) => {
    setFilterState(f);
    setParams(f === "All" ? {} : { filter: f.toLowerCase() }, { replace: true });
  };


  const counts = useMemo(() => {
    const c: Record<string, number> = { All: projects.length };
    projectCategories.forEach((cat) => (c[cat] = projects.filter((p) => p.categories.includes(cat)).length));
    return c;
  }, []);

  const shown = filter === "All" ? projects : projects.filter((p) => p.categories.includes(filter));

  return (
    <div>
      <PageHero
        shape="helm"
        title="Built because I needed them."
        description="Each one started as something I kept doing by hand at work. All open source, documented, and most run in a browser with nothing to install."
      />
      <section>
        <div className="wrap pb-16 sm:pb-24">
          <div className="flex flex-wrap gap-2 mb-8" role="tablist" aria-label="Filter projects">
            {(["All", ...projectCategories] as Filter[]).map((f) => (
              <button
                key={f}
                role="tab"
                aria-selected={filter === f}
                onClick={() => setFilter(f)}
                className={cn(
                  "h-10 px-4 rounded-full border text-[15px] font-medium transition-colors",
                  filter === f ? "bg-sign text-ink border-transparent" : "border-border text-foreground hover:border-foreground/50"
                )}
              >
                {f} <span className="opacity-70">{counts[f]}</span>
              </button>
            ))}
          </div>
          <h2 className="sr-only">{filter === "All" ? "All projects" : `${filter} projects`}</h2>
          <div className="grid md:grid-cols-2 gap-5">
            {shown.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default ProjectsPage;
