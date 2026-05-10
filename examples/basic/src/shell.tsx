import { useLocation, useMatches } from "toy-navigation-router/react";
import type { ReactNode } from "react";

const links = [
  { href: "/", label: "Home" },
  { href: "/users", label: "Users" },
  { href: "/users/1", label: "User 1" },
  { href: "/settings", label: "Settings" },
  { href: "/missing", label: "404" },
];

export function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const location = useLocation();
  const matches = useMatches();

  return (
    <main className="app">
      <header className="topbar">
        <a className="brand" href="/" aria-label="toy-navigation-router home">
          <span>toy-navigation-router</span>
        </a>
        <nav>
          {links.map((link) => (
            <a
              aria-current={location.pathname === link.href ? "page" : undefined}
              href={link.href}
              key={link.href}
            >
              {link.label}
            </a>
          ))}
        </nav>
        <span className="nav-status">{matches.length} matches</span>
      </header>

      <section className="content">
        <header className="page-header">
          <div>
            <p className="eyebrow">Navigation API SPA router</p>
            <h1>{title}</h1>
            <p>{location.pathname}</p>
          </div>
          <div className="badge">same-document navigation</div>
        </header>

        {children}
      </section>
    </main>
  );
}
