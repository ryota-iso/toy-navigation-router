import { AppShell } from "../shell";

export default function Home() {
  return (
    <AppShell title="Home">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Minimal runtime</p>
          <h2>Route transitions without custom Link components.</h2>
          <p>
            通常の <code>{"<a href>"}</code> と Navigation API の intercept だけで SPA 遷移する
            example。
          </p>
        </div>

        <div className="terminal-card" aria-label="router configuration">
          <div className="terminal-bar">
            <span />
            <span />
            <span />
          </div>
          <pre>{`createRouter({
  routes: [
    { path: "/", component: page },
    { path: "/users/:id", component: page },
  ],
})`}</pre>
        </div>
      </section>

      <section className="metric-grid" aria-label="router capabilities">
        <div className="metric">
          <strong>0</strong>
          <span>runtime dependencies</span>
        </div>
        <div className="metric">
          <strong>a</strong>
          <span>native anchor navigation</span>
        </div>
        <div className="metric">
          <strong>API</strong>
          <span>Navigation API only</span>
        </div>
      </section>
    </AppShell>
  );
}
