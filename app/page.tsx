"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { dashboards, rancherDesktop, services } from "@/lib/config";
import { listMyApps, loadState, type AppState, type MyApp } from "@/lib/gateway";
import styles from "./page.module.css";

type Apps = MyApp[] | { error: string } | null;

const installTars = `curl -fsSL ${dashboards.dev}/tars \\\n  | sh && \\\n  tars init && \\\n  tars skills install`;
const installCcloud = `curl -fsSL ${dashboards.dev}/ccloud \\\n  | sh && \\\n  ccloud skills install`;

const setUp = [
  "Set up this machine for CloudWalk development.",
  `1. Install tars, set up the machine with it, and install its skills:\n${installTars}`,
  `2. Install ccloud and its skills:\n${installCcloud}`,
  `3. Install Rancher Desktop (${rancherDesktop}) if it is missing.`,
  "4. Confirm `tars --help` and `ccloud --help` run, and tell me anything that failed.",
].join("\n");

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
        <Image src="/cloudwalk-logo.png" alt="" width={45} height={32} priority />
        <h1 className={styles.title}>
          CloudWalk <span className={styles.accent}>Dev</span>
        </h1>
        <nav className={styles.switcher}>
          {[
            { name: "Internal", href: dashboards.internal },
            { name: "Customer", href: dashboards.customer },
            { name: "Dev", href: dashboards.dev, current: true },
            { name: "Datacenter", href: dashboards.datacenter },
          ].map((link) => (
            <a
              key={link.name}
              href={link.href}
              data-host={new URL(link.href).host}
              aria-current={link.current ? "page" : undefined}
            >
              {link.name}
            </a>
          ))}
        </nav>
      </header>
      <div className={styles.columns}>
        <div className={styles.setup}>
          <h2 className={styles.heading}>Tools</h2>
          <div className={styles.setUp}>
            <Prompt label="Set up your machine with your coding agent" text={setUp} />
          </div>
          <ul className={styles.tools}>
            <li>
              <a className={styles.toolName} href="/tars">
                tars
              </a>
              <span className={styles.tagline}>Sets up your machine.</span>
              <Command text={installTars} />
            </li>
            <li>
              <a className={styles.toolName} href="/ccloud">
                ccloud
              </a>
              <span className={styles.tagline}>Your apps in the cloud, from the terminal.</span>
              <Command text={installCcloud} />
            </li>
            <li>
              <OutLink className={styles.toolName} href={rancherDesktop}>
                Rancher Desktop
              </OutLink>
              <span className={styles.tagline}>Runs your apps locally.</span>
            </li>
          </ul>
          <h2 className={styles.heading}>Services</h2>
          <ul className={styles.tools}>
            {services.map((service) => (
              <li key={service.name}>
                <OutLink className={styles.toolName} href={service.href}>
                  {service.name}
                </OutLink>
                <span className={styles.tagline}>
                  {service.about}
                  {service.also && (
                    <>
                      {" · "}
                      <OutLink href={service.also}>{new URL(service.also).host}</OutLink>
                    </>
                  )}
                </span>
              </li>
            ))}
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
  const [state, setState] = useState<AppState | { error: string } | null>(null);

  useEffect(() => {
    loadState(app.name)
      .then(setState)
      .catch((error: Error) => setState({ error: error.message }));
  }, [app.name]);

  const clone = app.tools?.find((tool) => tool.clone)?.clone;

  return (
    <section className={styles.app} data-testid={`app-${app.name}`}>
      <a className={styles.appName} href={app.page} data-testid="open-app">
        {app.name}
      </a>
      {app.tenant && app.tenant !== app.name && <span className={styles.tenant}>{app.tenant}</span>}
      {clone && <Command text={clone} testId="clone" />}
      <Prompt label="Start on it with your coding agent" text={startOn(app)} />
      {state === null && <p className={styles.stateNote}>Loading…</p>}
      {state && "error" in state && (
        <p className={styles.stateNote} data-testid="state-error">
          Couldn&apos;t load its numbers: {state.error}.
        </p>
      )}
      {state && !("error" in state) && (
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

function startOn(app: MyApp) {
  const repository = app.tools?.find((tool) => tool.role === "repository");
  const board = app.tools?.find((tool) => tool.role === "board");
  return [
    `You're working on ${app.name}${repository ? `, in ${repository.name}` : ""}.`,
    ...(board ? [`Its work is tracked on the ${board.name} board: ${board.url}`] : []),
    `1. Clone it${repository?.clone ? `: ${repository.clone}` : "."}`,
    "2. Get it running locally and its tests passing.",
    board
      ? "3. Take the next ticket from the board. Write a failing test for it, make it pass, then clean up."
      : "3. Ask me which task to work on. Write a failing test for it, make it pass, then clean up.",
    `4. Open a pull request${board ? " that names the ticket" : ""}.`,
  ].join("\n");
}

function useCopy(text: string) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return { copied, copy };
}

function Prompt({ label, text }: { label: string; text: string }) {
  const { copied, copy } = useCopy(text);
  const [open, setOpen] = useState(false);

  return (
    <div className={styles.prompt}>
      <div className={styles.promptBar}>
        <span>{label}</span>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? "Hide prompt" : "Copy prompt"}
        </button>
      </div>
      {open && (
        <div className={styles.promptPanel}>
          <pre>{text}</pre>
          <button type="button" onClick={copy}>
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
    </div>
  );
}

function Command({ text, testId }: { text: string; testId?: string }) {
  const { copied, copy } = useCopy(text);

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
