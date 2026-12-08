import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { route } from "./route.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const assets = {
  tools: JSON.parse(read("tools.json")),
  installSh: read("installer/install.sh"),
  installPs1: read("installer/install.ps1"),
  page: read("page/index.html"),
  logo: readFileSync(new URL("../public/cloudwalk-logo.png", import.meta.url)).toString("base64"),
};

const ask = (path, headers = {}) => route(new Request(`https://cloudwalksolutions.dev${path}`, { headers }), assets);

const curl = { "user-agent": "curl/8.7.1", accept: "*/*" };
const powershell = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Microsoft Windows 10.0.26100; en-US) PowerShell/7.5.0" };
const browser = { "user-agent": "Mozilla/5.0 (Macintosh) Chrome/131.0", accept: "text/html,application/xhtml+xml,*/*;q=0.8" };

test("serves the CloudWalk logo on a tool's own path, which skips sign-in like its page", async () => {
  const response = await ask("/tars/cloudwalk-logo.png", browser);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/png");
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), new Uint8Array(Buffer.from(assets.logo, "base64")));
});

test("sets apart the step that teaches a coding agent to use the tool", async () => {
  const page = await (await ask("/ccloud", browser)).text();

  assert.match(page, /<li class="agent">[\s\S]*?<code>ccloud skills install<\/code>/);
});

test("a tool it does not know is not found", async () => {
  const response = await ask("/nothing", curl);

  assert.equal(response.status, 404);
});

for (const tool of ["shannon", "ccloud", "tars", "cllm"]) {
  test(`curl gets the shell installer for ${tool}, set up for ${tool}`, async () => {
    const response = await ask(`/${tool}`, curl);
    const script = await response.text();

    assert.equal(response.status, 200);
    assert.match(script, /^#!\/bin\/sh\n/);
    assert.match(script, new RegExp(`^repository="${assets.tools[tool].repository}"$`, "m"));
    assert.match(script, new RegExp(`^binary="${assets.tools[tool].binary}"$`, "m"));
  });

  test(`a browser gets the install page for ${tool}`, async () => {
    const response = await ask(`/${tool}`, browser);
    const page = await response.text();

    assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8");
    assert.match(page, new RegExp(`<h1>${tool}</h1>`));
    assert.ok(page.includes(assets.tools[tool].tagline));
    assert.ok(page.includes(`curl -fsSL https://cloudwalksolutions.dev/${tool} | sh`));
    for (const step of assets.tools[tool].steps) {
      const shown = step.command.replaceAll("<", "&lt;").replaceAll(">", "&gt;");
      assert.ok(page.includes(`<code>${shown}</code>`), shown);
    }
  });

  test(`/${tool}/install.sh is the shell installer, even in a browser`, async () => {
    const response = await ask(`/${tool}/install.sh`, browser);

    assert.match(await response.text(), /^#!\/bin\/sh\n/);
  });
}

test("PowerShell gets the Windows installer for shannon", async () => {
  const script = await (await ask("/shannon", powershell)).text();

  assert.match(script, /^\$repository = 'cloudwalksolutions\/shannon-cli'$/m);
  assert.match(script, /Expand-Archive/);
});

test("PowerShell is told when a tool has no Windows build, without closing the shell", async () => {
  const script = await (await ask("/ccloud", powershell)).text();

  assert.match(script, /^throw 'ccloud has no Windows build yet; see https:\/\/github.com\/cloudwalksolutions\/ccloud'$/m);
  assert.doesNotMatch(script, /\bexit\b/);
});

test("only a tool with a Windows build offers the Windows command on its page", async () => {
  const shannon = await (await ask("/shannon", browser)).text();
  const ccloud = await (await ask("/ccloud", browser)).text();

  assert.ok(shannon.includes("irm https://cloudwalksolutions.dev/shannon | iex"));
  assert.ok(!ccloud.includes("irm https://cloudwalksolutions.dev/ccloud"));
});
