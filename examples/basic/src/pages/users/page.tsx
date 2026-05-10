import { Outlet } from "toy-navigate-router/react";
import { AppShell } from "../../shell";

export default function Users() {
  return (
    <AppShell title="Users">
      <section className="split">
        <div className="panel">
          <h2>Users</h2>
          <div className="list">
            <a href="/users/1">User 1</a>
            <a href="/users/2">User 2</a>
            <a href="/users/encoded%20id">Encoded ID</a>
          </div>
        </div>

        <div className="panel">
          <Outlet />
        </div>
      </section>
    </AppShell>
  );
}
