export type Tool = { role: string; kind: string; name: string; url: string; clone?: string };

export type MyApp = { name: string; tenant?: string; page?: string; tools?: Tool[] };

export type AppState = {
  pulls?: { open: number };
  prod?: { up: boolean; uptime: number; requests: number; serverErrors: number };
  alerts?: { firing: number; titles: string[] };
};

async function ask<T>(path: string): Promise<T> {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error(`the dev gateway answered ${response.status}`);
  return response.json();
}

export async function listMyApps(): Promise<MyApp[]> {
  return (await ask<{ apps: MyApp[] }>("/v1/me/apps")).apps;
}

export function loadState(app: string): Promise<AppState> {
  return ask<AppState>(`/v1/apps/${encodeURIComponent(app)}/state`);
}
