"use client";

import { useEffect, useState } from "react";
import { listMyApps, loadState, type AppState, type MyApp } from "@/lib/gateway";
import tools from "@/tools.json";
import styles from "./page.module.css";

type Apps = MyApp[] | { error: string } | null;

const formatCount = (n: number) => new Intl.NumberFormat("en", { notation: "compact" }).format(n);
const formatShare = (share: number) => `${(share * 100).toFixed(2)}%`;

export default function Home() {
  const [apps, setApps] = useState<Apps>(null);

  useEffect(() => {
    listMyApps()
      .then(setApps)
      .catch((error: Error) => setApps({ error: error.message }));
  }, []);

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Developer dashboard</h1>
        <a className={styles.brand} href="https://cloudwalksolutions.io">
          CloudWalk Solutions
        </a>
      </header>
      <div className={styles.columns}>
        <div className={styles.setup}>
          <h2 className={styles.heading}>Tools</h2>
          <ul className={styles.tools}>
            {Object.entries(tools).map(([name, tool]) => (
              <li key={name}>
                <a className={styles.toolName} href={`/${name}`}>
                  {name}
                </a>
                <span className={styles.tagline}>{tool.tagline}</span>
                <code className={styles.command}>curl -fsSL https://cloudwalksolutions.dev/{name} | sh</code>
              </li>
            ))}
          </ul>
          <h2 className={styles.heading}>First steps</h2>
          <ol className={styles.steps}>
            <li>Install ccloud and sign in to the region your app is built in.</li>
            <li>Open your app here for its repository, board and pull requests.</li>
            <li>Clone the repository and open a pull request. It gets an environment of its own.</li>
            <li>Start by using the app the way a user would, and say what looks or acts wrong.</li>
          </ol>
        </div>
        <div className={styles.apps}>
          <h2 className={styles.heading}>Your apps</h2>
          {apps === null && <p className={styles.note}>Loading…</p>}
          {apps && "error" in apps && (
            <p className={styles.note} data-testid="gateway-error">
              Could not list your apps: {apps.error}.
            </p>
          )}
          {Array.isArray(apps) && apps.length === 0 && <p className={styles.note}>You develop no apps yet.</p>}
          {Array.isArray(apps) && apps.map((app) => <AppCard key={app.name} app={app} />)}
        </div>
      </div>
    </main>
  );
}

function AppCard({ app }: { app: MyApp }) {
  const [state, setState] = useState<AppState | null>(null);

  useEffect(() => {
    loadState(app.name)
      .then(setState)
      .catch(() => {});
  }, [app.name]);

  return (
    <a className={styles.app} href={app.page} data-testid={`app-${app.name}`}>
      <span className={styles.appName}>{app.name}</span>
      {app.tenant && app.tenant !== app.name && <span className={styles.tenant}>{app.tenant}</span>}
      {state && (
        <dl className={styles.state}>
          {state.pulls && <Stat label="Open PRs" testId="pulls" value={String(state.pulls.open)} />}
          {state.prod && (
            <>
              <Stat label="Live" testId="prod" value={state.prod.up ? "Up" : "Down"} tone={state.prod.up ? styles.up : styles.down} />
              <Stat label="Uptime, 30d" testId="uptime" value={formatShare(state.prod.uptime)} />
              <Stat label="Requests, 30d" testId="requests" value={formatCount(state.prod.requests)} />
              <Stat label="Errors, 30d" testId="errors" value={formatShare(state.prod.serverErrors)} />
            </>
          )}
          {state.alerts && (
            <Stat
              label="Alerts firing"
              testId="alerts"
              value={String(state.alerts.firing)}
              tone={state.alerts.firing > 0 ? styles.down : undefined}
            />
          )}
        </dl>
      )}
    </a>
  );
}

function Stat({ label, value, testId, tone }: { label: string; value: string; testId: string; tone?: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className={tone} data-testid={testId}>
        {value}
      </dd>
    </div>
  );
}
