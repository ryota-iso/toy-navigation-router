import { AppShell } from "../shell";

export default function Home() {
  return (
    <AppShell title="Home">
      <section className="panel">
        <h2>Navigation API only</h2>
        <p>
          この example は通常の <code>{"<a href>"}</code> を使い、router が Navigation API の
          navigate event を intercept して SPA 遷移に変換する。
        </p>
      </section>
    </AppShell>
  );
}
