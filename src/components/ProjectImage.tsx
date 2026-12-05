import type { Project } from "@/data/projects";
import { cn } from "@/lib/utils";

/**
 * A project's cover. When the project has a dark-theme version, both are in the
 * markup and CSS shows the one matching the site theme; the hidden one is
 * lazy, so the browser never downloads it.
 */
const ProjectImage = ({ project, className }: { project: Project; className?: string }) => {
  const src = project.images[0];
  if (!src) return null;
  const alt = `${project.title} screenshot: ${project.description.split(". ")[0].replace(/\.$/, "")}`;
  const common = { alt, loading: "lazy" as const, decoding: "async" as const, width: 1920, height: 1080 };
  if (!project.imageDark) return <img src={src} {...common} className={className} />;
  return (
    <>
      <img src={src} {...common} className={cn(className, "dark:hidden")} />
      <img src={project.imageDark} {...common} className={cn(className, "hidden dark:block")} />
    </>
  );
};

export default ProjectImage;
