import { Outlet } from "toy-navigation-router/react";
import { AppShell } from "../../shell";

export default function Users() {
  return (
    <AppShell title="Users">
      <section className="split">
        <div className="panel">
          <p className="eyebrow">Nested routes</p>
          <h2>Users</h2>
          <div className="list">
            <a href="/users/1">
              <span>User 1</span>
              <small>/users/1</small>
            </a>
            <a href="/users/2">
              <span>User 2</span>
              <small>/users/2</small>
            </a>
            <a href="/users/encoded%20id">
              <span>Encoded ID</span>
              <small>/users/encoded%20id</small>
            </a>
          </div>
        </div>

        <div className="panel outlet-panel">
          <Outlet />
        </div>
      </section>
    </AppShell>
  );
}
