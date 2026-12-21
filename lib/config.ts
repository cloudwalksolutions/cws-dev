export const dashboards = {
  internal: "https://cloudwalksolutions.org",
  customer: "https://cloudwalksolutions.com",
  dev: "https://cloudwalksolutions.dev",
  datacenter: "https://cloudwalksolutions.net",
};

export const rancherDesktop = "https://rancherdesktop.io";

export type Service = { name: string; about: string; href: string; also?: string };

export const services: Service[] = [
  { name: "Shannon", about: "CloudWalk's own AI", href: "https://shannon.cloudwalksolutions.ai", also: "https://shannon.money" },
  { name: "Automations", about: "Workflows with n8n.", href: "https://automations.cloudwalksolutions.dev" },
  { name: "Video", about: "Screen recordings to share, with Cap.", href: "https://video.cloudwalksolutions.dev" },
  { name: "Session Replay", about: "Watch what a user did in an app, with OpenReplay.", href: "https://replay.cloudwalksolutions.dev" },
  { name: "SFTP", about: "File transfer for development and testing.", href: "https://sftpgo.cloudwalksolutions.dev/web/client" },
];
