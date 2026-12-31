import { z } from "zod";

const token = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().int().positive(),
  user: z.object({ id: z.string().uuid() }),
});

export function databaseConfig() {
  const address = process.env["INDEX_SUPABASE_URL"];
  const key = process.env["INDEX_SUPABASE_PUBLISHABLE"];
  if (!address || !key?.startsWith("sb_publishable_")) return null;
  const url = new URL(address);
  if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) return null;
  return { url, key };
}

export async function authRequest(path: string, init: RequestInit = {}) {
  const config = databaseConfig();
  if (!config) return null;
  const headers = new Headers(init.headers);
  headers.set("apikey", config.key);
  headers.set("content-type", "application/json");
  return fetch(new URL("/auth/v1/" + path, config.url), {
    ...init,
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
}

export async function passwordSession(email: string, password: string) {
  const response = await authRequest("token?grant_type=password", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (!response?.ok) return null;
  const result = token.safeParse(await response.json());
  return result.success ? result.data : null;
}

let runtime: { key: string; email: string; access: string; expiresAt: number } | undefined;

export async function runtimeToken() {
  const config = databaseConfig();
  const email = process.env["INDEX_RUNTIME_EMAIL"];
  const password = process.env["INDEX_RUNTIME_PASSWORD"];
  if (!config || !email || !password) throw new Error("Index runtime credentials are missing");
  if (
    runtime?.key === config.key &&
    runtime.email === email &&
    runtime.expiresAt > Date.now() + 30_000
  ) {
    return runtime.access;
  }
  const session = await passwordSession(email, password);
  if (!session) throw new Error("Index runtime sign-in failed");
  const access = session.access_token;
  const check = await fetch(new URL("/rest/v1/rpc/index_runtime_authorized", config.url), {
    method: "POST",
    headers: {
      apikey: config.key,
      Authorization: "Bearer " + access,
      "Content-Type": "application/json",
    },
    body: "{}",
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
  if (!check.ok || (await check.json()) !== true)
    throw new Error("Index runtime account is not enrolled");
  runtime = { key: config.key, email, access, expiresAt: Date.now() + session.expires_in * 1000 };
  return access;
}
