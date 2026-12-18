const site = "https://cloudwalksolutions.dev";

const escapeHtml = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const fill = (template, values) =>
  template.replaceAll(/@@([A-Z_]+)@@/g, (placeholder, key) => values[key] ?? placeholder);

const describeInstall = (name, tool) => ({
  NAME: name,
  REPOSITORY: tool.repository,
  PROJECT: tool.project,
  BINARY: tool.binary,
  NEXT: tool.steps[0].command,
  INSTALL_DIR_VARIABLE: `${name.toUpperCase()}_INSTALL_DIR`,
});

const renderCommand = (command, os) =>
  `        <div class="command"${os ? ` data-os="${os}"` : ""}${os === "windows" ? " hidden" : ""}><code>${escapeHtml(command)}</code><button type="button">Copy</button></div>`;

const renderInstall = (name, tool) => {
  const unix = `curl -fsSL ${site}/${name} | sh`;
  if (!tool.windows) return renderCommand(unix);
  return [
    `        <div class="tabs" role="tablist">`,
    `          <button role="tab" aria-selected="true" data-os="unix">macOS · Linux</button>`,
    `          <button role="tab" aria-selected="false" data-os="windows">Windows</button>`,
    `        </div>`,
    renderCommand(unix, "unix"),
    renderCommand(`irm ${site}/${name} | iex`, "windows"),
  ].join("\n");
};

const renderSteps = (tool) =>
  tool.steps
    .map((step) => `      <li${step.agent ? ' class="agent"' : ""}>\n        <h2>${escapeHtml(step.title)}</h2>\n${renderCommand(step.command)}\n      </li>`)
    .join("\n");

const installPrompt = (name, tool) =>
  [
    `Install ${name} on this machine: ${tool.tagline}`,
    `1. Install it: curl -fsSL ${site}/${name} | sh${tool.windows ? ` (on Windows, in PowerShell: irm ${site}/${name} | iex)` : ""}`,
    ...tool.steps.map((step, i) => `${i + 2}. ${step.title}: ${step.command}`),
    "Ask me for any value written in <angle brackets>, and tell me anything that failed.",
  ].join("\n");

const renderPrompt = (name, tool) =>
  [
    `    <div class="prompt">`,
    `      <div class="bar"><span>Install it with your coding agent</span><button type="button" aria-expanded="false">Copy prompt</button></div>`,
    `      <div class="panel" hidden><pre>${escapeHtml(installPrompt(name, tool))}</pre><button type="button">Copy</button></div>`,
    `    </div>`,
  ].join("\n");

const renderPage = (name, tool, template) =>
  fill(template, {
    NAME: name,
    TAGLINE: escapeHtml(tool.tagline),
    REPOSITORY: tool.repository,
    PROMPT: renderPrompt(name, tool),
    INSTALL: renderInstall(name, tool),
    STEPS: renderSteps(tool),
    ABOUT: tool.about ? `    <section class="about">${tool.about}</section>` : "",
  });

const refuseWindows = (name, tool) =>
  `throw '${name} has no Windows build yet; see https://github.com/${tool.repository}'\n`;

const respond = (body, type) => new Response(body, { headers: { "content-type": `${type}; charset=utf-8` } });

export async function route(request, assets) {
  const [name, file] = new URL(request.url).pathname.split("/").filter(Boolean);
  const tool = Object.hasOwn(assets.tools, name ?? "") ? assets.tools[name] : undefined;
  if (!tool) return new Response("Not found\n", { status: 404 });

  const userAgent = request.headers.get("user-agent") ?? "";
  const accept = request.headers.get("accept") ?? "";
  const wanted = file ?? (/PowerShell\//.test(userAgent) ? "install.ps1" : accept.includes("text/html") ? "index.html" : "install.sh");

  switch (wanted) {
    case "install.sh":
      return respond(fill(assets.installSh, describeInstall(name, tool)), "text/plain");
    case "install.ps1":
      return respond(tool.windows ? fill(assets.installPs1, describeInstall(name, tool)) : refuseWindows(name, tool), "text/plain");
    case "index.html":
      return respond(renderPage(name, tool, assets.page), "text/html");
    case "cloudwalk-logo.png":
      return new Response(Uint8Array.from(atob(assets.logo), (c) => c.charCodeAt(0)), {
        headers: { "content-type": "image/png", "cache-control": "max-age=86400" },
      });
    default:
      return new Response("Not found\n", { status: 404 });
  }
}
