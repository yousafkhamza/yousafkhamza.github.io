import { useState } from "react";
import { skillGroups } from "@/data/skills";
import { cn } from "@/lib/utils";

type View = "list" | "yaml";

const Yaml = () => (
  <pre className="bg-strip text-[hsl(40_16%_88%)] rounded-[var(--radius)] p-5 sm:p-6 overflow-x-auto font-code text-[13px] leading-[1.75]">
    <code>
      <span className="text-[hsl(210_8%_55%)]"># stack.yaml — daily: my main tools · also: shipped with before</span>
      {"\n"}
      <span className="text-[hsl(150_52%_60%)]">apiVersion</span>: engineer/v1{"\n"}
      <span className="text-[hsl(150_52%_60%)]">kind</span>: Stack{"\n"}
      <span className="text-[hsl(150_52%_60%)]">metadata</span>:{"\n"}
      {"  "}<span className="text-[hsl(150_52%_60%)]">name</span>: yousaf-k-hamza{"\n"}
      <span className="text-[hsl(150_52%_60%)]">spec</span>:{"\n"}
      {skillGroups.map((g) => (
        <span key={g.id}>
          {"  "}<span className="text-[hsl(40_90%_65%)]">{g.id}</span>:{"\n"}
          {"    "}<span className="text-[hsl(150_52%_60%)]">daily</span>: [{g.daily.join(", ")}]{"\n"}
          {g.also.length > 0 && (
            <>
              {"    "}<span className="text-[hsl(150_52%_60%)]">also</span>: [
              <span className="text-[hsl(210_8%_65%)]">{g.also.join(", ")}</span>]{"\n"}
            </>
          )}
        </span>
      ))}
    </code>
  </pre>
);

/** one row per area: main tools carry a dot, the rest are what I have also shipped with */
const List = () => (
  <dl>
    {skillGroups.map((g, i) => (
      <div
        key={g.id}
        className="dots-t py-6 grid lg:grid-cols-[220px_1fr] gap-x-8 gap-y-3"
        style={{ ["--dc" as string]: `color-mix(in oklab, var(--d1), var(--d3) ${Math.round((i / (skillGroups.length - 1)) * 100)}%)` }}
      >
        <dt className="text-[20px] font-semibold tracking-[-0.02em]">{g.label}</dt>
        <dd className="flex flex-wrap gap-1.5">
          {g.daily.map((s) => (
            <span key={s} className="tool-on">
              {s}
            </span>
          ))}
          {g.also.map((s) => (
            <span key={s} className="tool">
              {s}
            </span>
          ))}
        </dd>
      </div>
    ))}
  </dl>
);

const StackView = () => {
  const [view, setView] = useState<View>("list");
  return (
    <div>
      <div className="seg mb-5" role="tablist" aria-label="Stack view">
        {(["list", "yaml"] as View[]).map((v) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={cn("seg-btn", v === "yaml" && "font-code font-medium text-[14px]")}
          >
            {v === "list" ? "Plain list" : "stack.yaml"}
          </button>
        ))}
      </div>
      {view === "list" ? <List /> : <Yaml />}
    </div>
  );
};

export default StackView;
