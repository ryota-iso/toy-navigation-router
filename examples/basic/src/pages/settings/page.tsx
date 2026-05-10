import { useState } from "react";
import { useBlocker, useBeforeNavigate, useNavigate } from "toy-navigation-router/react";
import { block } from "toy-navigation-router";
import { AppShell } from "../../shell";

export default function Settings() {
  const [dirty, setDirty] = useState(false);
  const [blockingMode, setBlockingMode] = useState<"dialog" | "direct">("dialog");
  const blocker = useBlocker(dirty && blockingMode === "dialog");
  const navigate = useNavigate();

  useBeforeNavigate(dirty && blockingMode === "direct", () => {
    return block("dirty form");
  });

  return (
    <AppShell title="Settings">
      <section className="panel settings">
        <div>
          <p className="eyebrow">Before navigate hooks</p>
          <h2>Blocking state</h2>
        </div>

        <div className="setting-row">
          <div>
            <strong>Unsaved changes</strong>
            <span>Navigation will be blocked while this is enabled.</span>
          </div>
          <label className="toggle">
            <input
              checked={dirty}
              type="checkbox"
              onChange={(event) => setDirty(event.currentTarget.checked)}
            />
            <span>{dirty ? "On" : "Off"}</span>
          </label>
        </div>

        <div className="segmented" aria-label="blocking mode">
          <button
            className={blockingMode === "dialog" ? "active" : ""}
            type="button"
            onClick={() => setBlockingMode("dialog")}
          >
            Dialog blocker
          </button>
          <button
            className={blockingMode === "direct" ? "active" : ""}
            type="button"
            onClick={() => setBlockingMode("direct")}
          >
            Direct block
          </button>
        </div>

        <button className="primary" type="button" onClick={() => void navigate("/users/1")}>
          Navigate to /users/1
        </button>
      </section>

      {blocker.state === "blocked" && (
        <div className="dialog" role="dialog" aria-modal="true">
          <div>
            <h2>未保存の変更がある</h2>
            <p>
              {blocker.from.pathname} から {blocker.to.pathname} に移動するか
            </p>
            <div className="actions">
              <button className="primary" type="button" onClick={blocker.proceed}>
                移動する
              </button>
              <button type="button" onClick={blocker.reset}>
                キャンセル
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
