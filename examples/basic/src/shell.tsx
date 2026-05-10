import { useLocation, useMatches } from "toy-navigate-router/react";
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
      <aside className="sidebar">
        <div className="brand">toy-navigate-router</div>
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
      </aside>

      <section className="content">
        <header className="header">
          <div>
            <h1>{title}</h1>
            <p>{location.pathname}</p>
          </div>
          <div className="badge">{matches.length} matches</div>
        </header>

        {children}
      </section>
    </main>
  );
}
