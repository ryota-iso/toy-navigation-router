import { useLocation } from "toy-navigation-router/react";
import { AppShell } from "../../shell";

export default function NotFound() {
  const location = useLocation();

  return (
    <AppShell title="Not Found">
      <section className="panel empty-state">
        <p className="eyebrow">Catch-all route</p>
        <h2>404</h2>
        <p>{location.pathname} に一致する route がない。</p>
      </section>
    </AppShell>
  );
}
