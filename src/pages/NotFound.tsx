import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ThemeProvider } from "@/components/ui/ThemeProvider";

const NotFound = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = "Page not found · Yousaf Hamza";
  }, []);

  return (
    <ThemeProvider defaultTheme="light">
      <main className="min-h-screen bg-background text-foreground flex items-center">
        <div className="wrap max-w-[640px]">
          <h1 className="h-page mb-7">This page isn't running.</h1>
          <pre className="panel p-6 font-code text-[13.5px] leading-[1.8] overflow-x-auto">
            <span className="text-muted-foreground">$ curl -I https://yousafkhamza.github.io{pathname}</span>
            {"\n"}HTTP/2 <span className="text-bad">404</span>
            {"\n"}x-reason: no such route
            {"\n"}x-hint: it was probably renamed during the redesign
          </pre>
          <Link to="/" className="btn-primary mt-6">
            Back to the home page
          </Link>
        </div>
      </main>
    </ThemeProvider>
  );
};

export default NotFound;
