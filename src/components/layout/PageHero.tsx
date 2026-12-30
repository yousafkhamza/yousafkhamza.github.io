import { ReactNode } from "react";
import DotCloud from "@/components/dots/DotCloud";
import { ShapeId } from "@/components/dots/shapes";

interface PageHeroProps {
  title: ReactNode;
  description?: ReactNode;
  /** what the dots draw on this page */
  shape: ShapeId;
  children?: ReactNode;
}

/** top of every inner page: the title, and the dots in that page's shape */
const PageHero = ({ title, description, shape, children }: PageHeroProps) => (
  <div className="wrap grid md:grid-cols-[1.15fr_1fr] items-center gap-x-8 pt-6 md:pt-4 pb-12 md:pb-10">
    <div className="order-2 md:order-1">
      <h1 className="h-page">{title}</h1>
      {description && <p className="lede mt-6">{description}</p>}
      {children}
    </div>
    <div className="order-1 md:order-2 h-[230px] md:h-[440px] -mx-5 md:mx-0">
      <DotCloud shapes={[shape]} />
    </div>
  </div>
);

export default PageHero;
