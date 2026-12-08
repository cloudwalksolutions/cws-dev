# cloudwalksolutions.dev

One-line installs for CloudWalk's command-line tools.

| Tool | macOS, Linux | Windows |
|------|--------------|---------|
| [shannon](https://github.com/cloudwalksolutions/shannon-cli) | `curl -fsSL https://cloudwalksolutions.dev/shannon \| sh` | `irm https://cloudwalksolutions.dev/shannon \| iex` |
| [ccloud](https://github.com/cloudwalksolutions/ccloud) | `curl -fsSL https://cloudwalksolutions.dev/ccloud \| sh` | |
| [tars](https://github.com/cloudwalksolutions/machine-setup) | `curl -fsSL https://cloudwalksolutions.dev/tars \| sh` | |

Open any of them in a browser for its install page.

## How it works

One Cloudflare Worker answers `cloudwalksolutions.dev/<tool>` according to who asks:

| Client | Gets |
|--------|------|
| PowerShell | The Windows installer, or a message when the tool has no Windows build |
| A browser | The tool's install page |
| Anything else (curl, wget) | The shell installer |

`/<tool>/install.sh` and `/<tool>/install.ps1` always return that installer. Every tool's paths
skip sign-in; everything else on `cloudwalksolutions.dev` is the developer dashboard, behind it.

The installers download the tool's latest GitHub release for the machine and check it against
the release's `checksums.txt`. They install to `~/.local/bin` (`%LOCALAPPDATA%\Programs\<tool>`
on Windows), or to `<TOOL>_INSTALL_DIR` when set, and add that directory to PATH only after
asking.

## Adding a tool

Add an entry to `tools.json`. The tool's releases must be named
`<project>_<version>_<os>_<arch>.tar.gz` (`.zip` on Windows), with a `checksums.txt`, as GoReleaser
names them by default.

| Field | Holds |
|-------|-------|
| `repository` | `owner/name` on GitHub |
| `project` | The archive name's first part |
| `binary` | The executable inside the archive |
| `windows` | Whether it ships a Windows build |
| `tagline` | The line under its name on the page |
| `steps` | What to run after installing; the first is printed when the install finishes. A step with `"agent": true`, the one installing the tool's skills for coding agents, is set apart on the page |
| `about` | Optional HTML shown under the steps |

## The developer dashboard

`https://cloudwalksolutions.dev` exists to get a developer developing. It is one page: the tools to
install and the first steps on one side, the signed-in developer's apps on the other. Each app is a
card showing its open pull requests, whether it is up, and its usage, and it opens the app's own
page, where the repository, board, environments and pull requests are.

The site knows no apps. It asks the CloudWalk dev gateway which apps the developer has and how each
is doing, so an app is added or changed without touching this repository.

It is a static Next.js export (`app/`, the gateway calls in `lib/`) served by nginx (`Dockerfile`,
`nginx.conf`). It reads the gateway on its own origin under `/v1/`, which Cloudflare
routes there, so the site has no backend of its own. The CloudWalk platform builds and deploys it
from `.cloudwalk/workflows/` and `helm/values/`, with a preview for every pull request.

## Development

| Gate | Command |
|------|---------|
| Worker specs | `yarn test:worker` |
| What a client would get | `node scripts/render.js <tool> install.sh` |
| Lint, types | `yarn lint`, `yarn typecheck` |
| Dashboard end to end | `yarn build`, `PORT=3131 yarn serve`, then `APP_URL=http://127.0.0.1:3131 yarn e2e` |

Every PR runs the Worker specs, lints the installers as they're served, and installs every tool's
latest release with them on macOS, Linux and Windows; the platform runs the dashboard's gates.
Terraform in `terraform/` plans on PRs and applies on merge, then checks the live site.

## License

[Apache-2.0](LICENSE). See [NOTICE](NOTICE).

## Contributors

- [Walker O'Brien](https://github.com/walkerobrien-cw)
