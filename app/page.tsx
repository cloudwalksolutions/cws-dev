"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { listMyApps, loadState, type AppState, type MyApp } from "@/lib/gateway";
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
      <a className={styles.back} href="https://cloudwalksolutions.org">
        ← CloudWalk Internal
      </a>
      <header className={styles.header}>
        <Image src="/cloudwalk-logo.png" alt="" width={45} height={32} priority />
        <h1 className={styles.title}>
          CloudWalk <span className={styles.accent}>Dev</span>
        </h1>
      </header>
      <div className={styles.columns}>
        <div className={styles.setup}>
          <h2 className={styles.heading}>Tools</h2>
          <ul className={styles.tools}>
            <li>
              <a className={styles.toolName} href="/tars">
                tars
              </a>
              <span className={styles.tagline}>Sets up your machine.</span>
              <Command text={"curl -fsSL https://cloudwalksolutions.dev/tars | sh && \\\n  tars init && \\\n  tars skills install"} />
            </li>
            <li>
              <a className={styles.toolName} href="/ccloud">
                ccloud
              </a>
              <span className={styles.tagline}>Your apps in the cloud, from the terminal.</span>
              <Command text={"curl -fsSL https://cloudwalksolutions.dev/ccloud | sh && \\\n  ccloud skills install"} />
            </li>
            <li>
              <OutLink className={styles.toolName} href="https://rancherdesktop.io">
                Rancher Desktop
              </OutLink>
              <span className={styles.tagline}>Runs your apps locally.</span>
            </li>
          </ul>
          <h2 className={styles.heading}>Services</h2>
          <ul className={styles.tools}>
            <li>
              <OutLink className={styles.toolName} href="https://shannon.cloudwalksolutions.ai">
                Shannon
              </OutLink>
              <span className={styles.tagline}>
                CloudWalk&apos;s own AI · <OutLink href="https://shannon.money">shannon.money</OutLink>
              </span>
            </li>
            <li>
              <OutLink className={styles.toolName} href="https://automations.cloudwalksolutions.dev">
                Automations
              </OutLink>
              <span className={styles.tagline}>Workflows with n8n.</span>
            </li>
            <li>
              <OutLink className={styles.toolName} href="https://video.cloudwalksolutions.dev">
                Video
              </OutLink>
              <span className={styles.tagline}>Screen recordings to share, with Cap.</span>
            </li>
            <li>
              <OutLink className={styles.toolName} href="https://sftpgo.cloudwalksolutions.dev/web/client">
                SFTP
              </OutLink>
              <span className={styles.tagline}>File transfer for development and testing.</span>
            </li>
          </ul>
          <h2 className={styles.heading}>First steps</h2>
          <ol className={styles.steps}>
            <li>Clone your app&apos;s repositories.</li>
            <li>Run the app.</li>
            <li>Get its tests passing.</li>
            <li>Add a failing test.</li>
            <li>Get it passing.</li>
            <li>Clean up.</li>
            <li>Repeat.</li>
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

  const clone = app.tools?.find((tool) => tool.clone)?.clone;

  return (
    <section className={styles.app} data-testid={`app-${app.name}`}>
      <a className={styles.appName} href={app.page} data-testid="open-app">
        {app.name}
      </a>
      {app.tenant && app.tenant !== app.name && <span className={styles.tenant}>{app.tenant}</span>}
      {clone && <Command text={clone} testId="clone" />}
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
    </section>
  );
}

function OutLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return (
    <a className={className} href={href} target="_blank" rel="noopener">
      {children}
    </a>
  );
}

function Command({ text, testId }: { text: string; testId?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className={styles.command}>
      <code data-testid={testId}>{text}</code>
      <button type="button" onClick={copy}>
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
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
