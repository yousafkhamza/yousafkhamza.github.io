import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Moon, Sun, Menu, X, FileDown, Search } from "lucide-react";
import { openCommandMenu } from "@/components/CommandMenu";
import { useTheme } from "@/components/ui/ThemeProvider";
import { cn } from "@/lib/utils";
import { profile } from "@/data/profile";
import { OPEN_TO_WORK } from "@/data/availability";

const navLinks = [
  { label: "Experience", to: "/experience" },
  { label: "Projects", to: "/projects" },
  { label: "Services", to: "/services" },
  { label: "Contact", to: "/contact" },
];

/** the letters YH as a 7 x 5 grid of dots */
const MARK = ["1010101", "1010101", "0100111", "0100101", "0100101"];
export const DotMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 70 50" className={className} aria-hidden="true">
    {MARK.flatMap((row, y) =>
      [...row].map((on, x) => (
        <circle
          key={`${x}-${y}`}
          cx={x * 10 + 5}
          cy={y * 10 + 5}
          r={on === "1" ? 4.8 : 0}
          fill={x < 3 ? "var(--d3)" : "var(--d2)"}
        />
      ))
    )}
  </svg>
);

const iconBtn = "w-10 h-10 inline-flex items-center justify-center rounded-full hover:bg-secondary transition-colors";

const Header = () => {
  const { theme, setTheme } = useTheme();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isDark =
    theme === "dark" ||
    (theme === "system" && typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b transition-colors",
        scrolled || open ? "bg-background border-border" : "bg-transparent border-transparent"
      )}
    >
      <div className="wrap h-16 flex items-center justify-between gap-2 sm:gap-4">
        <Link to="/" className="flex items-center gap-3 max-[399px]:gap-2 min-w-0" aria-label={`${profile.name}, home`}>
          <DotMark className="w-10 max-[399px]:w-8 h-auto shrink-0" />
          <span className="text-[18px] max-[399px]:text-[16px] font-semibold tracking-[-0.02em] truncate">{profile.name}</span>
          {OPEN_TO_WORK && (
            <span className="hidden xl:inline-flex items-center gap-1.5 text-[14px] text-ok">
              <span className="dot" /> Open to new roles
            </span>
          )}
        </Link>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Main">
          {navLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                cn(
                  "relative px-3 py-2 text-[16px] font-medium rounded-full transition-colors",
                  isActive
                    ? "text-foreground after:absolute after:left-1/2 after:-translate-x-1/2 after:bottom-0 after:w-1.5 after:h-1.5 after:rounded-full after:bg-primary"
                    : "text-muted-foreground hover:text-foreground"
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1 max-[399px]:gap-0">
          <button type="button" onClick={openCommandMenu} className={iconBtn} aria-label="Search the site" title="Search (Ctrl K)">
            <Search className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className={iconBtn}
            aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
          >
            {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>
          <a href={profile.resume} target="_blank" rel="noopener" className="hidden sm:inline-flex btn-primary h-10 px-4 text-[15px] ml-1">
            <FileDown className="w-4 h-4" /> Resume
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className={cn(iconBtn, "lg:hidden")}
            aria-label="Menu"
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="lg:hidden bg-background border-t border-border" aria-label="Mobile">
          <div className="wrap py-4 flex flex-col">
            {[{ label: "Home", to: "/" }, ...navLinks].map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end
                className={({ isActive }) =>
                  cn("py-3 text-[24px] font-semibold tracking-[-0.03em]", isActive ? "text-yousaf" : "text-foreground")
                }
              >
                {l.label}
              </NavLink>
            ))}
            <a href={profile.resume} target="_blank" rel="noopener" className="btn-primary mt-4">
              <FileDown className="w-4 h-4" /> Download resume
            </a>
          </div>
        </nav>
      )}
    </header>
  );
};

export default Header;
