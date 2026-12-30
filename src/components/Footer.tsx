import { Link } from "react-router-dom";
import { profile } from "@/data/profile";

const link = "py-1 text-muted-foreground hover:text-foreground transition-colors self-start";

const Footer = () => (
  <footer className="dots-t">
    <div className="wrap py-12 grid gap-10 sm:grid-cols-[1.6fr_1fr_1fr] text-[16px]">
      <div>
        <div className="text-[20px] font-semibold tracking-[-0.02em]">
          {profile.name} <span className="font-normal text-muted-foreground">({profile.altName})</span>
        </div>
        <p className="mt-2 max-w-[42ch] text-muted-foreground">
          {profile.role}. Based in {profile.location}.
        </p>
      </div>
      <div className="flex flex-col">
        <span className="font-semibold mb-1">Elsewhere</span>
        <a className={link} href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a className={link} href={profile.github} target="_blank" rel="noopener noreferrer">GitHub</a>
        <a className={link} href={profile.medium} target="_blank" rel="noopener noreferrer">Medium</a>
        <a className={link} href={`mailto:${profile.email}`} title={profile.email}>Email</a>
      </div>
      <div className="flex flex-col">
        <span className="font-semibold mb-1">On this site</span>
        <Link className={link} to="/projects">Projects</Link>
        <Link className={link} to="/services">Career guidance</Link>
        <Link className={link} to="/play">On-call games</Link>
      </div>
    </div>
    <div className="wrap pb-10 text-[14px] text-muted-foreground flex flex-wrap justify-between gap-2">
      <span>© 2027 {profile.name}</span>
      <span>Your IP address is used to look up your rough location, for local times and prices. No tracking or ads.</span>
      <span>Built with GitHub Actions, served by GitHub Pages</span>
    </div>
  </footer>
);

export default Footer;
